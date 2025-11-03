using Microsoft.AspNetCore.Mvc;
using MoonDecors.Models;
using System.Text.Json;

namespace MoonDecors.Controllers
{
    // Public controller that displays the gallery
    public class HomeController : Controller
    {
        private readonly IWebHostEnvironment _env;

        public HomeController(IWebHostEnvironment env)
        {
            _env = env;
        }

        public IActionResult Index()
        {
            // Load products from wwwroot/data/products.json
            string dataPath = Path.Combine(_env.WebRootPath, "data", "products.json");
            List<Product> products = new();

            if (System.IO.File.Exists(dataPath))
            {
                string json = System.IO.File.ReadAllText(dataPath);
                products = JsonSerializer.Deserialize<List<Product>>(json) ?? new List<Product>();
            }

            // Pass products to the view
            return View(products);
        }

        public IActionResult Privacy()
        {
            ViewData["Title"] = "Privacy Policy - Moon Decors";
            return View();
        }

        public IActionResult Error()
        {
            return View();
        }

        
    }
}
    

