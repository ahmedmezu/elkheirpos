
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    // بيانات تجريبية فقط
    if (username === "admin" && password === "123456") {

        message.style.color = "green";
        message.textContent = "تم تسجيل الدخول بنجاح";

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1000);

    } else {

        message.style.color = "red";
        message.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة";

    }

});
