using Microsoft.AspNetCore.Mvc;
using MoonDecors.Models;
using System.Text.Json;

namespace MoonDecors.Controllers
{
    public class AdminController : Controller
    {
        private readonly IWebHostEnvironment _env;
        private readonly string _dataFilePath;

        public AdminController(IWebHostEnvironment env)
        {
            _env = env;
            _dataFilePath = Path.Combine(_env.WebRootPath, "data", "products.json");
        }

        private List<Product> LoadProducts()
        {
            if (!System.IO.File.Exists(_dataFilePath))
                return new List<Product>();

            var json = System.IO.File.ReadAllText(_dataFilePath);
            return JsonSerializer.Deserialize<List<Product>>(json) ?? new List<Product>();
        }

        private void SaveProducts(List<Product> products)
        {
            var json = JsonSerializer.Serialize(products, new JsonSerializerOptions { WriteIndented = true });
            System.IO.File.WriteAllText(_dataFilePath, json);
        }

        // Admin dashboard
        public IActionResult Index()
        {
            var products = LoadProducts();
            return View(products);
        }

        // ADD PRODUCT (GET)
        public IActionResult Create() => View();

        // ADD PRODUCT (POST)
        [HttpPost]
        public IActionResult Create(Product product, IFormFile? ImageFile)
        {
            var products = LoadProducts();

            // Handle image upload
            if (ImageFile != null && ImageFile.Length > 0)
            {
                var uploadsDir = Path.Combine(_env.WebRootPath, "images");
                if (!Directory.Exists(uploadsDir))
                    Directory.CreateDirectory(uploadsDir);

                var fileName = Guid.NewGuid() + Path.GetExtension(ImageFile.FileName);
                var filePath = Path.Combine(uploadsDir, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    ImageFile.CopyTo(stream);
                }

                product.ImageUrl = "/images/" + fileName;
            }

            product.Id = products.Any() ? products.Max(p => p.Id) + 1 : 1;

            // ✅ Set creation & update timestamps
            product.CreatedAt = DateTime.UtcNow;
            product.UpdatedAt = DateTime.UtcNow;

            products.Add(product);
            SaveProducts(products);

            return RedirectToAction("Index");
        }

        // EDIT PRODUCT (GET)
        public IActionResult Edit(int id)
        {
            var product = LoadProducts().FirstOrDefault(p => p.Id == id);
            if (product == null) return NotFound();
            return View(product);
        }

        // EDIT PRODUCT (POST)
        [HttpPost]
        public IActionResult Edit(Product product, IFormFile? ImageFile)
        {
            var products = LoadProducts();
            var existing = products.FirstOrDefault(p => p.Id == product.Id);
            if (existing == null) return NotFound();

            existing.Name = product.Name;
            existing.Description = product.Description;
            existing.Price = product.Price;

            // Handle image replacement
            if (ImageFile != null && ImageFile.Length > 0)
            {
                var uploadsDir = Path.Combine(_env.WebRootPath, "images");
                if (!Directory.Exists(uploadsDir))
                    Directory.CreateDirectory(uploadsDir);

                var fileName = Guid.NewGuid() + Path.GetExtension(ImageFile.FileName);
                var filePath = Path.Combine(uploadsDir, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    ImageFile.CopyTo(stream);
                }

                existing.ImageUrl = "/images/" + fileName;
            }

            // ✅ Update timestamp only
            existing.UpdatedAt = DateTime.UtcNow;

            SaveProducts(products);
            return RedirectToAction("Index");
        }

        // DELETE PRODUCT
        public IActionResult Delete(int id)
        {
            var products = LoadProducts();
            var product = products.FirstOrDefault(p => p.Id == id);
            if (product == null) return NotFound();

            products.Remove(product);
            SaveProducts(products);
            return RedirectToAction("Index");
        }
    }
}
