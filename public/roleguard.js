// // roleGuard.js
// (function () {
//   const allowedPages = {
//     buyer: ["buyer_dashboard.html", "user.html"],
//     seller: ["seller_dashboard.html"],
//     admin: ["admin.html","buyer_dashboard.html", "user.html", "seller_dashboard.html"],
//   };

const currentPage = window.location.pathname.split("/").pop();
const user = JSON.parse(localStorage.getItem("webuser"));
if (!user) {
  window.location.href = "login.html";
}

//   // 🚫 If not logged in → redirect to login
//   if (!user) {
//     if (currentPage !== "login.html" && currentPage !== "register.html") {
//       alert("⚠️ Please login first!");
//       window.location.href = "login.html";
//     }
//     return;
//   }

//   const role = user.role?.toLowerCase();

//   // 🧭 If role is undefined → logout and redirect
//   if (!role) {
//     localStorage.removeItem("webuser");
//     alert("❌ Invalid user session. Please login again.");
//     window.location.href = "login.html";
//     return;
//   }

//   // 🛑 If current page is not allowed for this role → redirect
//   const allowed = allowedPages[role] || [];
//   if (!allowed.includes(currentPage)) {
//     alert(`🚫 Access denied! ${role.toUpperCase()}s cannot access this page.`);
//     // Redirect them to their dashboard
//     switch (role) {
//       case "buyer":
//         window.location.href = "user.html";
//         break;
//       case "seller":
//         window.location.href = "seller_dashboard.html";
//         break;
//       case "admin":
//         window.location.href = "admin.html";
//         break;
//       default:
//         window.location.href = "login.html";
//     }
//   }
// })();



