// Script.js

document.addEventListener("DOMContentLoaded", () => {
    const dynamicContent = document.getElementById("dynamicContent");
    

    const homePageHTML = `
        <h2>Welcome to the Portal</h2>
        <p>Select an option from the menu to proceed.</p>

        <div class="info-section mt-4">
            <h2>Career Path Predictor & Achievement Tracker</h2>
            <p>Empowering students and faculty with insights and direction using AI.</p>
            <p>
                Welcome to our intelligent web-based platform designed to help students and faculty track their achievements and predict future career paths. Using machine learning and advanced OCR + NLP technologies, our system extracts key information from uploaded certificates and provides data-driven career recommendations.
            </p>
            <br><br><br><br><br><br><br><br><br><br><br><br><br><br>

            <div class="row mt-4">
                <div class="col-md-6 d-flex">
                    <div class="card shadow-sm w-100 h-100 d-flex flex-column">
                        <div class="card-body">
                            <h5 class="card-title">✨ Key Features</h5>
                            <ul class="features">
                                <li>Easy Certificate Upload – Upload your certificates in image format</li>
                                <li>Smart Achievement Extraction – Uses OCR and NLP to extract details</li>
                                <li>Career Path Prediction – Powered by Neural Networks</li>
                                <li>Personalized Dashboard – Separate dashboards for Students & Faculty</li>
                                <li>Secure Login System – Data protection and user authentication</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="col-md-6 d-flex">
                    <div class="card shadow-sm w-100 h-100 d-flex flex-column">
                        <div class="card-body">
                            <h5 class="card-title">⚙ How It Works</h5>
                            <ul class="steps">
                                <li>Create an Account – Sign up as a student or faculty</li>
                                <li>Upload Certificates – Upload images of your achievements</li>
                                <li>System Extracts Data – Automatic extraction using OCR & NLP</li>
                                <li>Get Career Suggestions – AI predicts your suitable career path</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    function showHomePage() {
        dynamicContent.innerHTML = homePageHTML;
    }

    function toggleDropdown(id) {
        const dropdown = document.getElementById(id);
        if (dropdown) {
            dropdown.style.display = dropdown.style.display === "block" ? "none" : "block";
        }
    }

    document.getElementById("homeLink")?.addEventListener("click", (e) => {
        e.preventDefault();
        showHomePage();
    });

    document.getElementById("loginLink")?.addEventListener("click", (e) => {
        e.preventDefault();
        toggleDropdown("loginDropdown");
    });

    document.getElementById("createAccountLink")?.addEventListener("click", (e) => {
        e.preventDefault();
        toggleDropdown("createAccountDropdown");
    });

    function showLoginForm(role) {
        dynamicContent.innerHTML = `
            <div class="form-container">
                <h2>${role} Login</h2>
                <div class="form-group">
                    <label for="loginEmail">Email:</label>
                    <input type="email" id="loginEmail" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="loginPassword">Password:</label>
                    <input type="password" id="loginPassword" class="form-control" required>
                </div>
                <button id="loginButton" class="btn-primary">Log In</button>
                <p id="loginMessage"></p>
                <p><a href="#" id="forgotPasswordLink">Forgot Password?</a></p>
            </div>
        `;

        document.getElementById("loginButton")?.addEventListener("click", async () => {
            let email = document.getElementById("loginEmail").value;
            let password = document.getElementById("loginPassword").value;
            try {
                const response = await fetch("http://localhost:5000/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password, role })
                });

                const result = await response.json();
                document.getElementById("loginMessage").textContent = result.message;

                if (result.redirect) {
                    if (role === "Student") {
                        sessionStorage.setItem("studentId", result.studentId);
                        sessionStorage.setItem("studentName", result.studentName);
                    } else if (role === "Faculty") {
                        sessionStorage.setItem("facultyId", result.studentId);
                        sessionStorage.setItem("facultyName", result.studentName);
                    } else if (role === "Admin") {
                        sessionStorage.setItem("adminId", result.studentId);
                        sessionStorage.setItem("adminName", result.studentName);
                    }
                    window.location.href = result.redirect;
                }
            } catch (error) {
                console.error("Error during login:", error);
                document.getElementById("loginMessage").textContent = "❌ Login failed!";
            }
        });

        document.getElementById("forgotPasswordLink")?.addEventListener("click", () => {
            showForgotPasswordForm(role);
        });
    }

    function showCreateAccountForm(role) {
        let yearField = role === "Student" ? 
            `<div class="form-group"><label for="year">Year:</label><input type="text" id="year" class="form-control" required></div>` : "";

        dynamicContent.innerHTML = `
            <div class="form-container">
                <h2>${role} Registration</h2>
                <div class="form-group">
                    <label for="name">Name:</label>
                    <input type="text" id="name" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="email">Email:</label>
                    <input type="email" id="email" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="phone">Phone:</label>
                    <input type="text" id="phone" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="password">Password:</label>
                    <input type="password" id="password" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="confirmPassword">Confirm Password:</label>
                    <input type="password" id="confirmPassword" class="form-control" required>
                </div>
                ${yearField}
                <button id="createAccountButton" class="btn-primary">Create Account</button>
                <p id="registrationMessage"></p>
            </div>
        `;

        document.getElementById("createAccountButton")?.addEventListener("click", async () => {
            let name = document.getElementById("name").value;
            let email = document.getElementById("email").value;
            let phone = document.getElementById("phone").value;
            let password = document.getElementById("password").value;
            let confirmPassword = document.getElementById("confirmPassword").value;
            let year = document.getElementById("year")?.value || null;

            if (password !== confirmPassword) {
                document.getElementById("registrationMessage").textContent = "❌ Passwords do not match!";
                return;
            }

            try {
                const response = await fetch("http://localhost:5000/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, phone, password, role, year }),
                });

                const result = await response.json();
                document.getElementById("registrationMessage").textContent = result.message;
            } catch (error) {
                console.error("Error during registration:", error);
                document.getElementById("registrationMessage").textContent = "❌ Registration failed!";
            }
        });
    }

    function showForgotPasswordForm(role) {
        dynamicContent.innerHTML = `
            <div class="form-container">
                <h2>${role} Password Reset</h2>
                <div class="form-group">
                    <label for="resetEmail">Enter your email:</label>
                    <input type="email" id="resetEmail" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="newPassword">New Password:</label>
                    <input type="password" id="newPassword" class="form-control" required>
                </div>
                <button id="resetButton" class="btn-primary">Reset Password</button>
                <p id="resetMessage"></p>
            </div>
        `;

        document.getElementById("resetButton")?.addEventListener("click", async () => {
            const email = document.getElementById("resetEmail").value;
            const newPassword = document.getElementById("newPassword").value;

            try {
                const response = await fetch("http://localhost:5000/reset-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, newPassword, role }),
                });

                const result = await response.json();
                document.getElementById("resetMessage").textContent = result.message;
            } catch (error) {
                console.error("Reset error:", error);
                document.getElementById("resetMessage").textContent = "❌ Reset failed!";
            }
        });
    }

    document.getElementById("studentLogin")?.addEventListener("click", () => showLoginForm("Student"));
    document.getElementById("facultyLogin")?.addEventListener("click", () => showLoginForm("Faculty"));
    document.getElementById("adminLogin")?.addEventListener("click", () => showLoginForm("Admin"));

    document.getElementById("studentAccount")?.addEventListener("click", () => showCreateAccountForm("Student"));
    document.getElementById("facultyAccount")?.addEventListener("click", () => showCreateAccountForm("Faculty"));

    showHomePage();
});