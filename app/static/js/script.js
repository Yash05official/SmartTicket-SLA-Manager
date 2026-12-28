
const API_URL = "/api";

// Get saved login token
function getToken() {
    return localStorage.getItem("access_token");
}

// Common API request function
async function apiRequest(endpoint, options = {}) {
    const token = getToken();

    const response = await fetch(API_URL + endpoint, {
        ...options,
        headers: {
            ...(options.headers || {}),
            ...(token ? {
                "Authorization": "Bearer " + token
            } : {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || "Request failed: HTTP " + response.status
        );
    }

    return data;
}

// LOGIN
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const message = document.getElementById("loginMessage");
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            message.textContent = "Signing in...";
            message.style.color = "#2563b9";

            try {
                const response = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                });

                const result = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        result.detail || "Login failed"
                    );
                }

                localStorage.setItem(
                    "access_token",
                    result.access_token
                );

                const userResponse = await fetch("/api/auth/me", {
                    headers: {
                        "Authorization": "Bearer " + result.access_token
                    }
                });

                const user = await userResponse.json().catch(() => ({}));

                if (!userResponse.ok) {
                    throw new Error(
                        user.detail || "Could not verify account role."
                    );
                }

                message.textContent = "Login successful!";
                message.style.color = "green";

                if (user.role === "Administrator") {
                    window.location.href = "/dashboard/admin";
                } else if (user.role === "Support Agent") {
                    window.location.href = "/dashboard/agent";
                } else if (user.role === "Employee") {
                    window.location.href = "/dashboard/employee";
                } else {
                    throw new Error("Unknown account role.");
                }

            } catch (error) {
                localStorage.removeItem("access_token");
                message.textContent = error.message;
                message.style.color = "red";
            }
        });
    }

    // DEMO ACCOUNT BUTTONS
    document.querySelectorAll(".demo-account").forEach(button => {
        button.addEventListener("click", function () {
            document.getElementById("email").value =
                this.dataset.email;

            document.getElementById("password").value =
                this.dataset.password;

            document.getElementById("loginMessage").textContent = "";
        });
    });

    // LOAD DASHBOARD DATA
    if (
        document.getElementById("totalTickets") ||
        document.getElementById("recentTicketsTable")
    ) {
        loadDashboard();
        loadRecentTickets();
    }
});


// DASHBOARD SUMMARY
async function loadDashboard() {
    try {
        const data = await apiRequest("/dashboard/summary");

        setText("totalTickets", data.total_tickets ?? data.total);
        setText("openTickets", data.open_tickets ?? data.open);
        setText("inProgressTickets", data.in_progress_tickets ?? data.in_progress);
        setText("resolvedTickets", data.resolved_tickets ?? data.resolved);
        setText("dueSoonTickets", data.due_soon_tickets ?? data.due_soon);
        setText("overdueTickets", data.overdue_tickets ?? data.overdue);

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}


// UPDATE DASHBOARD NUMBERS
function setText(id, value) {
    const element = document.getElementById(id);

    if (element && value !== undefined) {
        element.textContent = value;
    }
}


// LOAD RECENT TICKETS
async function loadRecentTickets() {

    const table = document.getElementById("recentTicketsTable");

    if (!table) return;

    table.innerHTML =
        '<tr><td colspan="5">Loading tickets...</td></tr>';

    try {
        const tickets = await apiRequest("/tickets/");

        if (!Array.isArray(tickets)) {
            throw new Error("Invalid ticket data received.");
        }

        table.innerHTML = "";

        if (tickets.length === 0) {
            table.innerHTML =
                '<tr><td colspan="5">No tickets found.</td></tr>';
            return;
        }

        tickets.slice(0, 5).forEach(ticket => {

            const row = document.createElement("tr");

            const createdAt = ticket.created_at
                ? new Date(
                    ticket.created_at.endsWith("Z")
                        ? ticket.created_at
                        : ticket.created_at + "Z"
                ).toLocaleString("en-IN")
                : "-";

            const values = [
                ticket.ticket_number || ("#" + ticket.id),
                ticket.title || "-",
                ticket.priority || "-",
                ticket.status || "-",
                createdAt
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        console.error("Ticket loading error:", error);

        table.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "Unable to load tickets: " + error.message;

        row.appendChild(cell);
        table.appendChild(row);
    }
}
