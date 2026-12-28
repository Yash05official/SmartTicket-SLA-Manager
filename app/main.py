
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import RedirectResponse

from app.database import Base, engine
from app import models
from app.routers import auth, users, tickets, dashboard


app = FastAPI(
    title="Enterprise Support Ticket & SLA Tracking System",
    description="A role-based support ticket management and SLA tracking application.",
    version="1.0.0"
)


# STATIC FILES
app.mount(
    "/static",
    StaticFiles(directory="app/static"),
    name="static"
)


# HTML TEMPLATES
templates = Jinja2Templates(directory="app/templates")


# REGISTER API ROUTERS
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(tickets.router)
app.include_router(dashboard.router)


# CREATE DATABASE TABLES
@app.on_event("startup")
def create_database_tables():
    Base.metadata.create_all(bind=engine)


# HOME PAGE
@app.get("/")
def home():
    return RedirectResponse(url="/login", status_code=303)


# LOGIN PAGE
@app.get("/login")
def login_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="login.html"
    )


# GENERAL DASHBOARD
@app.get("/dashboard")
def dashboard_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="dashboard.html"
    )


# ADMINISTRATOR DASHBOARD
@app.get("/dashboard/admin")
def admin_dashboard_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="admin_dashboard.html"
    )


# SUPPORT AGENT DASHBOARD
@app.get("/dashboard/agent")
def agent_dashboard_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="agent_dashboard.html"
    )


# EMPLOYEE DASHBOARD
@app.get("/dashboard/employee")
def employee_dashboard_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="employee_dashboard.html"
    )


# TICKET MANAGEMENT PAGE
@app.get("/tickets")
def tickets_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="tickets.html"
    )


# CREATE TICKET PAGE
@app.get("/create-ticket")
def create_ticket_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="create_ticket.html"
    )


# TICKET DETAILS PAGE
@app.get("/ticket/{ticket_id}")
def ticket_detail_page(request: Request, ticket_id: int):
    return templates.TemplateResponse(
        request=request,
        name="ticket_detail.html",
        context={"ticket_id": ticket_id}
    )


# USER MANAGEMENT PAGE
@app.get("/users")
def users_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="users.html"
    )


# HEALTH CHECK
@app.get("/health")
def health_check():
    return {"status": "healthy"}
