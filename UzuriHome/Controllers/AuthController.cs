using Microsoft.AspNetCore.Mvc;

namespace MoonDecors.Controllers
{
    public class AuthController : Controller
    {
        private readonly IConfiguration _config;

        public AuthController(IConfiguration config)
        {
            _config = config;
        }

        [HttpGet]
        public IActionResult Login() => View();

        [HttpPost]
        public IActionResult Login(string username, string password)
        {
            // Get credentials from appsettings.json
            var adminUser = _config["Admin:Username"] ?? "admin";
            var adminPass = _config["Admin:Password"] ?? "12345";

            if (username == adminUser && password == adminPass)
            {
                HttpContext.Session.SetString("IsLoggedIn", "true");
                return RedirectToAction("Index", "Admin");
            }

            ViewBag.Error = "Invalid username or password.";
            return View();
        }

        public IActionResult Logout()
        {
            HttpContext.Session.Remove("IsLoggedIn");
            return RedirectToAction("Login");
        }
    }
}
