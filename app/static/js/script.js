
const API_URL = "/api";

// ==============================
// AUTHENTICATION
// ==============================

function getToken() {
    return localStorage.getItem("access_token");
}

async function apiRequest(endpoint, options = {}) {
    const token = getToken();

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || `Request failed: ${response.status}`);
    }

    return data;
}

// ==============================
// DATE AND TIME FORMAT
// ==============================

function formatSubmittedDate(dateValue) {
    if (!dateValue) return "-";

    const normalizedDate = dateValue.endsWith("Z")
        ? dateValue
        : dateValue + "Z";

    const date = new Date(normalizedDate);

    if (isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// ==============================
// LOGIN
// ==============================

document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("loginForm");

    if (!loginForm) return;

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
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.detail || "Login failed");
            }

            localStorage.setItem("access_token", result.access_token);

            const userResponse = await fetch("/api/auth/me", {
                headers: {
                    Authorization: "Bearer " + result.access_token
                }
            });

            if (!userResponse.ok) {
                throw new Error("Could not verify account role.");
            }

            const user = await userResponse.json();

            message.textContent = "Login successful!";
            message.style.color = "green";

            if (user.role === "Administrator") {
                location.href = "/dashboard/admin";
            } else if (user.role === "Support Agent") {
                location.href = "/dashboard/agent";
            } else if (user.role === "Employee") {
                location.href = "/dashboard/employee";
            } else {
                throw new Error("Unknown account role.");
            }

        } catch (error) {
            localStorage.removeItem("access_token");
            message.textContent = error.message;
            message.style.color = "red";
        }
    });

    document.querySelectorAll(".demo-account").forEach(button => {
        button.addEventListener("click", function () {
            document.getElementById("email").value = this.dataset.email;
            document.getElementById("password").value = this.dataset.password;
            document.getElementById("loginMessage").textContent = "";
        });
    });
});

// ==============================
// LOGOUT
// ==============================

document.addEventListener("DOMContentLoaded", function () {
    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            localStorage.removeItem("access_token");
            window.location.href = "/login";
        });
    }
});

// ==============================
// DASHBOARD STATISTICS
// ==============================

async function loadDashboard() {
    try {
        const data = await apiRequest("/dashboard/summary");
        const summary = data.summary || data;

        const values = {
            totalTickets: summary.total_tickets,
            openTickets: summary.open_tickets,
            inProgressTickets: summary.in_progress_tickets,
            resolvedTickets: summary.resolved_tickets,
            dueSoonTickets: summary.due_soon_tickets,
            overdueTickets: summary.overdue_tickets
        };

        Object.entries(values).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value ?? 0;
            }
        });

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}

// ==============================
// RECENT TICKETS
// ==============================

async function loadRecentTickets() {
    const table = document.getElementById("recentTicketsTable");

    if (!table) return;

    try {
        const data = await apiRequest("/tickets/");

        const tickets = Array.isArray(data)
            ? data
            : (data.tickets || data.items || data.results || []);

        table.innerHTML = "";

        if (!tickets.length) {
            table.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-message">
                        No tickets found.
                    </td>
                </tr>`;
            return;
        }

        tickets.slice(0, 5).forEach(ticket => {
            const row = document.createElement("tr");

            const fields = [
                ticket.ticket_number || ticket.ticket_id || ticket.id || "-",
                ticket.title || ticket.subject || "-",
                ticket.priority || "-",
                ticket.status || "-",
                formatSubmittedDate(ticket.created_at)
            ];

            fields.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        console.error("Ticket loading error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    Unable to load tickets: ${error.message}
                </td>
            </tr>`;
    }
}

// ==============================
// CREATE TICKET
// ==============================

document.addEventListener("DOMContentLoaded", function () {
    const ticketForm = document.getElementById("createTicketForm");

    if (!ticketForm) return;

    ticketForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message = document.getElementById("ticketMessage");
        const submitButton = ticketForm.querySelector('button[type="submit"]');

        if (!message || !submitButton) {
            alert("Ticket form is missing its message or submit button element.");
            return;
        }

        const title = document.getElementById("title");
        const description = document.getElementById("description");
        const category = document.getElementById("category");
        const priority = document.getElementById("priority");

        if (!title || !description || !category || !priority) {
            message.textContent = "One or more ticket form fields could not be found.";
            message.style.color = "red";
            return;
        }

        const ticketData = {
            title: title.value.trim(),
            description: description.value.trim(),
            category: category.value,
            priority: priority.value
        };

        if (
            !ticketData.title ||
            !ticketData.description ||
            !ticketData.category ||
            !ticketData.priority
        ) {
            message.textContent = "Please fill in all fields.";
            message.style.color = "red";
            return;
        }

        if (!getToken()) {
            message.textContent = "Please log in again before submitting a ticket.";
            message.style.color = "red";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        message.textContent = "";

        try {
            const result = await apiRequest("/tickets/", {
                method: "POST",
                body: JSON.stringify(ticketData)
            });

            message.textContent =
                "Ticket submitted successfully! Ticket ID: " +
                result.ticket_number;

            message.style.color = "green";

            ticketForm.reset();

            setTimeout(() => {
                window.location.href = "/tickets";
            }, 1500);

        } catch (error) {
            console.error("Ticket submission error:", error);

            message.textContent = error.message;
            message.style.color = "red";

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Submit Ticket";
        }
    });
});

// ==============================
// INITIALIZE DASHBOARD
// ==============================

document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("totalTickets")) {
        loadDashboard();
    }

    if (document.getElementById("recentTicketsTable")) {
        loadRecentTickets();
    }
});
