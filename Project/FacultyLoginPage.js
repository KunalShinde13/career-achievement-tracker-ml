// FacultyLoginPage.js

document.addEventListener("DOMContentLoaded", () => {
    const facultyName = sessionStorage.getItem("facultyName") || "Faculty";
    const facultyId = sessionStorage.getItem("facultyId") || "";
    document.getElementById("facultyName").textContent = facultyName;
    document.getElementById("facultyId").value = facultyId;

    const startFilter = document.getElementById("startFilterYear");
    const endFilter = document.getElementById("endFilterYear");
    for (let year = 2015; year <= 2025; year++) {
        const option1 = document.createElement("option");
        option1.value = year;
        option1.textContent = year;
        startFilter.appendChild(option1);

        const option2 = document.createElement("option");
        option2.value = year;
        option2.textContent = year;
        endFilter.appendChild(option2);
    }
    toggleSections("dashboard");
    loadDashboardStats();
});

function showUploadSection() {
    toggleSections("upload");
}

function showViewSection() {
    toggleSections("view");
    fetchFacultyAchievements();
}

function showStudentSearch() {
    toggleSections("student");
}

function toggleSections(active) {
    const sections = {
        dashboard: document.getElementById("dashboardSection"),
        upload: document.getElementById("uploadSection"),
        view: document.getElementById("viewSection"),
        student: document.getElementById("studentSection"),
    };

    Object.entries(sections).forEach(([key, el]) => {
        if (el) {
            el.classList.toggle("d-none", key !== active && !(active === "upload" && key === "upload"));
        }
    });
}



function uploadAchievement() {
    const facultyId = document.getElementById("facultyId").value;
    const category = document.getElementById("category").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const file = document.getElementById("achievementFile").files[0];

    if (!facultyId || !category || !startDate || !endDate || !file) {
        alert("⚠️ Please fill all fields and select a file!");
        return;
    }

    const spinner = document.getElementById("loadingSpinner");
    if (spinner) spinner.classList.remove("d-none");

    const formData = new FormData();
    formData.append("faculty_id", facultyId);
    formData.append("category", category);
    formData.append("start_date", startDate);
    formData.append("end_date", endDate);
    formData.append("image", file);

    fetch("http://localhost:5000/upload-faculty-achievement", {
        method: "POST",
        body: formData,
    })
        .then(res => res.json())
        .then(data => {
            alert(data.message);
            showViewSection();
        })
        .catch(err => {
            console.error("❌ Upload error:", err);
            alert("❌ Upload failed!");
        })
        .finally(() => {
            if (spinner) spinner.classList.add("d-none");
        });
}

function fetchFacultyAchievements() {
    const facultyId = document.getElementById("facultyId").value;
    fetch(`http://localhost:5000/get-faculty-achievements/${facultyId}`)
        .then(res => res.json())
        .then(data => {
            const list = document.getElementById("achievementList");
            list.innerHTML = "";
            if (!data.length) {
                list.innerHTML = "<li class='list-group-item text-muted'>No achievements uploaded yet.</li>";
                return;
            }
            data.forEach(item => {
                const li = document.createElement("li");
                li.classList.add("list-group-item");
                li.innerHTML = `
                    <strong>Category:</strong> ${item.category}<br>
                    <strong>From:</strong> ${item.start_date} to ${item.end_date}<br>
                    <a href="http://localhost:5000/download-faculty-image/${item.id}" target="_blank" class="btn btn-sm btn-success mt-2">⬇️ Download</a>
                    <a href="http://localhost:5000/view-faculty-image/${item.id}" target="_blank" class="btn btn-sm btn-info mt-2 ms-2">👁️ View</a>
                    <button class="btn btn-sm btn-primary mt-2 ms-2" onclick="editFacultyAchievement(${item.id}, '${item.category}', '${item.start_date}', '${item.end_date}')">✏️ Edit</button>
                    <button class="btn btn-sm btn-danger mt-2 ms-2" onclick="deleteFacultyAchievement(${item.id})">🗑️ Delete</button>
                `;
                list.appendChild(li);
            });
        })
        .catch(err => {
            console.error("❌ Fetch error:", err);
        });
}


function editFacultyAchievement(id, category, startDate, endDate) {
    showUploadSection();
    document.getElementById("category").value = category;
    document.getElementById("startDate").value = startDate;
    document.getElementById("endDate").value = endDate;

    const updateBtn = document.createElement("button");
    updateBtn.id = "updateButton";
    updateBtn.className = "btn btn-warning mt-3";
    updateBtn.textContent = "Update Achievement";
    updateBtn.onclick = () => updateFacultyAchievement(id);

    const form = document.getElementById("uploadSection");
    document.getElementById("updateButton")?.remove();
    form.appendChild(updateBtn);
}

function updateFacultyAchievement(id) {
    const category = document.getElementById("category").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const file = document.getElementById("achievementFile").files[0];

    const formData = new FormData();
    formData.append("category", category);
    formData.append("start_date", startDate);
    formData.append("end_date", endDate);
    if (file) formData.append("image", file);

    fetch(`http://localhost:5000/update-faculty-achievement/${id}`, {
        method: "POST",
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        fetchFacultyAchievements();
        showViewSection();
    })
    .catch(err => {
        console.error("❌ Update error:", err);
        alert("❌ Update failed!");
    });
}

function deleteFacultyAchievement(id) {
    if (!confirm("Are you sure you want to delete this achievement?")) return;

    fetch(`http://localhost:5000/delete-faculty-achievement/${id}`, {
        method: "DELETE"
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        fetchFacultyAchievements();
    })
    .catch(err => {
        console.error("❌ Delete error:", err);
        alert("❌ Delete failed!");
    });
}


function fetchStudentAchievements() {
    const name = document.getElementById("studentSearch").value;
    const year = document.getElementById("studentYear").value;
    const fromYear = document.getElementById("startFilterYear").value;
    const toYear = document.getElementById("endFilterYear").value;

    const params = new URLSearchParams();
    if (name) params.append("name", name);
    if (year) params.append("year", year);
    if (fromYear) params.append("from", fromYear);
    if (toYear) params.append("to", toYear);

    fetch(`http://localhost:5000/search-student-achievements?${params.toString()}`)
        .then(res => res.json())
        .then(data => {
            const list = document.getElementById("studentAchievementList");
            list.innerHTML = "";
            if (!data.length) {
                list.innerHTML = "<li class='list-group-item text-muted'>No matching achievements found.</li>";
                return;
            }

            const seen = new Set();

            data.forEach(item => {
                if (!seen.has(item.student_id)) {
                    seen.add(item.student_id);

                    const studentItems = data.filter(d => d.student_id === item.student_id);
                   const achievementsHtml = studentItems.map(ach => `
    <li>
        <strong>Category:</strong> ${ach.category}<br>
        <strong>From:</strong> ${ach.start_date} to ${ach.end_date}<br>
        <a href="http://localhost:5000/view-student-image/${ach.id}" target="_blank" class="btn btn-sm btn-info mt-2 me-2">👁️ View</a>
        <a href="http://localhost:5000/download-student-image/${ach.id}" download target="_blank" class="btn btn-sm btn-success mt-2 me-2">⬇️ Download</a>
    </li>
`).join("<hr>");


                    const li = document.createElement("li");
                    li.classList.add("list-group-item");
                    li.innerHTML = `
                        <strong>Name:</strong> ${item.student_name}<br>
                        <strong>Year:</strong> ${item.student_year}<br>
                        ${achievementsHtml}
                        <button class="btn btn-sm btn-outline-primary mt-2" onclick="downloadStudentPDF(${item.student_id})">⬇ Download All as PDF</button>
                    `;
                    list.appendChild(li);
                }
            });
        })
        .catch(err => {
            console.error("❌ Search error:", err);
        });
}

function downloadMyAchievements() {
    const facultyId = document.getElementById("facultyId").value;
    window.open(`http://localhost:5000/download-faculty-achievements/${facultyId}`, "_blank");
}

function downloadStudentPDF(studentId) {
    window.open(`http://localhost:5000/download-student-achievements/${studentId}`, "_blank");
}

function logout() {
    sessionStorage.clear();
    window.location.href = "Server.html";
}

function loadDashboardStats() {
    fetch("http://localhost:5000/api/students/yearwise")
        .then(res => res.json())
        .then(data => {
            let total = 0;
            const yearCounts = { 1: 0, 2: 0, 3: 0, 4: 0 }; // ✅ make sure 4th year is included
            data.forEach(item => {
                const y = parseInt(item.academic_year);
                if (yearCounts[y] !== undefined) {
                    yearCounts[y] = item.count;
                    total += item.count;
                }
            });

            document.getElementById("totalStudents").textContent = total;
            document.getElementById("year1").textContent = yearCounts[1];
            document.getElementById("year2").textContent = yearCounts[2];
            document.getElementById("year3").textContent = yearCounts[3];
            document.getElementById("year4").textContent = yearCounts[4];


            renderStudentChart(yearCounts);
        })
        .catch(err => {
            console.error("❌ Dashboard stats load failed:", err);
        });
}



