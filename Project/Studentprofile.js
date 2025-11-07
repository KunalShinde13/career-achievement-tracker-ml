// Studentprofile.js (fully updated)

document.addEventListener("DOMContentLoaded", () => {
  const studentId = sessionStorage.getItem("studentId");
  document.getElementById("studentName").textContent = sessionStorage.getItem("studentName") || "Student";
  document.getElementById("studentId").value = studentId;

  // Load achievements and render charts on page load
  fetch(`http://localhost:5000/get-student-achievements/${studentId}`)
    .then(res => res.json())
    .then(data => {
      if (data.length > 0) {
        renderCharts(data);
      } else {
        console.log("No achievements found.");
      }
    })
    .catch(err => console.error("Chart data load error:", err));
});

function renderCharts(achievements) {
  const categoryCount = {};
  const monthlyCount = {};

  achievements.forEach(a => {
    categoryCount[a.category] = (categoryCount[a.category] || 0) + 1;
    const month = new Date(a.start_date).toLocaleString("default", { month: "short", year: "numeric" });
    monthlyCount[month] = (monthlyCount[month] || 0) + 1;
  });

  // PIE CHART
  const pieCtx = document.getElementById("categoryPieChart").getContext("2d");
  new Chart(pieCtx, {
    type: "pie",
    data: {
      labels: Object.keys(categoryCount),
      datasets: [{
        data: Object.values(categoryCount),
        backgroundColor: ["#007bff", "#28a745", "#ffc107", "#dc3545", "#6610f2"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: "Achievements by Category"
        }
      }
    }
  });

  // BAR CHART
  const barCtx = document.getElementById("monthlyColumnChart").getContext("2d");
  new Chart(barCtx, {
    type: "bar",
    data: {
      labels: Object.keys(monthlyCount),
      datasets: [{
        label: "Achievements",
        data: Object.values(monthlyCount),
        backgroundColor: "#17a2b8"
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: "Achievements by Month"
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}


function showUploadSection() {
    document.getElementById("uploadSection").classList.remove("d-none");
    document.getElementById("viewSection").classList.add("d-none");
}

function showViewSection() {
    document.getElementById("uploadSection").classList.add("d-none");
    document.getElementById("viewSection").classList.remove("d-none");
    fetchAchievements();
}

function uploadAchievement() {
    const studentId = parseInt(sessionStorage.getItem("studentId"), 10);
    const category = document.getElementById("category").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const fileInput = document.getElementById("achievementFile");
    const file = fileInput.files[0];

    if (!studentId || !file || !category || !startDate || !endDate) {
        alert("⚠️ Please fill all fields and select a file!");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("❌ File too large! Maximum allowed size is 5MB.");
        return;
    }

    document.getElementById("loadingSpinner").classList.remove("d-none");

    const formData = new FormData();
    formData.append("student_id", studentId);
    formData.append("category", category);
    formData.append("start_date", startDate);
    formData.append("end_date", endDate);
    formData.append("image", file);

    fetch("http://localhost:5000/upload-achievement", {
        method: "POST",
        body: formData,
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        fetchAchievements();
        showViewSection();
    })
    .catch(err => {
        console.error("❌ Upload error:", err);
        alert("❌ Upload failed!");
    })
    .finally(() => {
        document.getElementById("loadingSpinner").classList.add("d-none");
    });
}

function fetchAchievements() {
    const studentId = sessionStorage.getItem("studentId");

    fetch(`http://localhost:5000/get-student-achievements/${studentId}`)
        .then(response => response.json())
        .then(data => {
            let achievementList = document.getElementById("achievementList");
            achievementList.innerHTML = "";

            if (data.length === 0) {
                achievementList.innerHTML = "<li class='list-group-item text-muted'>No achievements uploaded yet.</li>";
                return;
            }

            data.forEach(achievement => {
                let listItem = document.createElement("li");
                listItem.classList.add("list-group-item");
                listItem.innerHTML = `
                    <strong>Category:</strong> ${achievement.category}<br>
                    <strong>Start:</strong> ${achievement.start_date}<br>
                    <strong>End:</strong> ${achievement.end_date}<br>
                    <a href="http://localhost:5000/download-student-image/${achievement.id}" target="_blank" class="btn btn-sm btn-success mt-2">⬇️ Download</a>
                    <a href="http://localhost:5000/view-student-image/${achievement.id}" target="_blank" class="btn btn-sm btn-info mt-2 ms-2">👁️ View</a>
                    <button class="btn btn-sm btn-primary mt-2 ms-2" onclick="editAchievement(${achievement.id}, '${achievement.category}', '${achievement.start_date}', '${achievement.end_date}')">✏️ Edit</button>
                    <button class="btn btn-sm btn-danger mt-2 ms-2" onclick="deleteAchievement(${achievement.id})">🗑️ Delete</button>
                `;
                achievementList.appendChild(listItem);
            });

            renderCharts(data); // render analytics
        })
        .catch(error => console.error("❌ Error fetching achievements:", error));
}

function deleteAchievement(id) {
    if (!confirm("Are you sure you want to delete this achievement?")) return;

    fetch(`http://localhost:5000/delete-achievement/${id}`, {
        method: "DELETE"
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        fetchAchievements();
    })
    .catch(err => {
        console.error("❌ Delete error:", err);
        alert("❌ Delete failed!");
    });
}



function editAchievement(id, category, startDate, endDate) {
    document.getElementById("uploadSection").classList.remove("d-none");
    document.getElementById("viewSection").classList.add("d-none");

    document.getElementById("category").value = category;
    document.getElementById("startDate").value = startDate;
    document.getElementById("endDate").value = endDate;

    const updateButton = document.createElement("button");
    updateButton.className = "btn btn-warning mt-3";
    updateButton.textContent = "Update Achievement";
    updateButton.onclick = () => updateAchievement(id);

    const form = document.getElementById("uploadSection");
    const oldButton = document.getElementById("updateButton");
    if (oldButton) oldButton.remove();
    updateButton.id = "updateButton";
    form.appendChild(updateButton);
}

function updateAchievement(id) {
    const category = document.getElementById("category").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const fileInput = document.getElementById("achievementFile");
    const file = fileInput.files[0];

    const formData = new FormData();
    formData.append("category", category);
    formData.append("start_date", startDate);
    formData.append("end_date", endDate);
    if (file) formData.append("image", file);

    fetch(`http://localhost:5000/update-achievement/${id}`, {
        method: "POST",
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        fetchAchievements();
        showViewSection();
    })
    .catch(err => {
        console.error("❌ Update error:", err);
        alert("❌ Update failed!");
    });
}

function downloadAllAchievements() {
    const studentId = sessionStorage.getItem("studentId");
    window.open(`http://localhost:5000/download-all-achievements/${studentId}`, "_blank");
}

function logout() {
    sessionStorage.clear();
    window.location.href = "Server.html";
}

// ----------------------
// Chart rendering logic
// ----------------------

function renderCharts(achievements) {
    const categoryCount = {};
    const monthlyCount = {};

    achievements.forEach(a => {
        // Pie chart data
        categoryCount[a.category] = (categoryCount[a.category] || 0) + 1;

        // Column chart data
        const month = new Date(a.start_date).toLocaleString("default", { month: "short", year: "numeric" });
        monthlyCount[month] = (monthlyCount[month] || 0) + 1;
    });

    // Destroy old charts if needed
    if (window.pieChart) window.pieChart.destroy();
    if (window.barChart) window.barChart.destroy();

    // PIE CHART
    const pieCtx = document.getElementById("categoryPieChart").getContext("2d");
    window.pieChart = new Chart(pieCtx, {
        type: "pie",
        data: {
            labels: Object.keys(categoryCount),
            datasets: [{
                data: Object.values(categoryCount),
                backgroundColor: ["#007bff", "#28a745", "#ffc107", "#dc3545", "#6610f2"]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: "Achievements by Category"
                }
            }
        }
    });

    // COLUMN CHART
    const barCtx = document.getElementById("monthlyColumnChart").getContext("2d");
    window.barChart = new Chart(barCtx, {
        type: "bar",
        data: {
            labels: Object.keys(monthlyCount),
            datasets: [{
                label: "Achievements",
                data: Object.values(monthlyCount),
                backgroundColor: "#17a2b8"
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: "Achievements by Month"
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}







function showUploadSection() {
    document.getElementById("uploadSection").classList.remove("d-none");
    document.getElementById("viewSection").classList.add("d-none");
    document.getElementById("analyticsSection").classList.add("d-none");
}

function showViewSection() {
    document.getElementById("uploadSection").classList.add("d-none");
    document.getElementById("viewSection").classList.remove("d-none");
    document.getElementById("analyticsSection").classList.add("d-none");
    fetchAchievements();
}
