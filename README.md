# CarRental (db_keyless_project)

A car rental web app: browse vehicles, reserve one for a date range and see your bookings.

| Part | Tech | Folder |
|---|---|---|
| Frontend | React + Vite | `frontend/` |
| Backend API | Python + Flask | `backend/` |
| Database | MySQL 8 | `db/` (`schema.sql`, `mock_data.sql`) |

When you run it locally, the frontend is at http://localhost:5173. Vite forwards every `/api/...` request to the Flask backend on http://localhost:5000, and the backend talks to MySQL on port 3306.

---

## Prerequisites

Install these first:

- **Git**
- **Python 3.11+**
- **Node.js 20.19+ or 22.12+** (required by Vite 8). Check with `node -v`.
- **MySQL 8**, either:
  - **Docker Desktop** (recommended; the steps below use it), or
  - a normal local MySQL install (e.g. MySQL Installer + Workbench)

> Commands below are for **Windows PowerShell**. Mac/Linux differences are listed in
> [Mac / Linux](#mac--linux).

---

## First-time setup

Do this once after cloning.

### 1. Clone the repo

```powershell
git clone https://github.com/Retroneek/db_keyless_project.git
cd db_keyless_project
```

### 2. Start MySQL and load the database

**Option A: Docker (recommended)**

```powershell
docker run --name carrental-mysql -e MYSQL_ROOT_PASSWORD=carrental -p 3306:3306 -d mysql:8.4
```

Wait about 30 seconds for MySQL to start. Repeat this until it prints `mysqld is alive`:

```powershell
docker exec carrental-mysql mysqladmin ping -uroot -pcarrental
```

Then create the database and load the sample data:

```powershell
Get-Content db\schema.sql -Raw | docker exec -i carrental-mysql mysql -uroot -pcarrental
Get-Content db\mock_data.sql -Raw | docker exec -i carrental-mysql mysql -uroot -pcarrental
```

**Option B: MySQL installed locally**

In MySQL Workbench, open and run `db/schema.sql`, then `db/mock_data.sql`. Alternatively, from a terminal with `mysql` on your PATH:

```powershell
Get-Content db\schema.sql -Raw | mysql -uroot -p
Get-Content db\mock_data.sql -Raw | mysql -uroot -p
```

**Check that it worked** (Docker version shown):

```powershell
docker exec carrental-mysql mysql -uroot -pcarrental CarRentalDB -e "SELECT COUNT(*) FROM Vehicle;"
```

You should see `1000`.

> A "Using a password on the command line interface can be insecure" warning is normal.

### 3. Install the backend packages

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
cd ..
```

### 4. Install the frontend packages

```powershell
cd frontend
npm install
cd ..
```

---

## Starting the application

You need **two terminals** (in VS Code, use the **+** button in the terminal panel).

### 0. Make sure MySQL is running (Docker only)

After a restart, open Docker Desktop and run:

```powershell
docker start carrental-mysql
```

### 1. Terminal 1: backend

```powershell
cd backend
$env:DB_PASSWORD = "carrental"      # or your own MySQL root password (Option B)
.\.venv\Scripts\python main.py
```

Leave this terminal running. It should print `Running on http://127.0.0.1:5000`.
To check it, open http://localhost:5000/api/customers/CUST-001. You should get JSON for Alex Morgan.

> `$env:DB_PASSWORD` only lasts for that terminal, so set it again each time you open a new one.

### 2. Terminal 2: frontend

```powershell
cd frontend
npm run dev
```

### 3. Open the app

Go to **http://localhost:5173**.

### Stopping

- Press **Ctrl+C** in both terminals.
- Docker only: `docker stop carrental-mysql`. Your data is kept for next time.

---

## Database settings

The backend reads these environment variables:

| Variable | Default | Notes |
|---|---|---|
| `DB_HOST` | `localhost` | |
| `DB_USER` | `root` | |
| `DB_PASSWORD` | *(empty)* | Docker setup above uses `carrental` |
| `DB_NAME` | `CarRentalDB` | |

Most people only need to set `DB_PASSWORD`.

---

## Resetting the database

Re-run the two load commands. You also need to do this **after pulling changes to anything in `db/`**:

```powershell
Get-Content db\schema.sql -Raw | docker exec -i carrental-mysql mysql -uroot -pcarrental
Get-Content db\mock_data.sql -Raw | docker exec -i carrental-mysql mysql -uroot -pcarrental
```

This **deletes all bookings** and reloads the sample data.

Each person has their **own local database**, so bookings you make don't show up for your partners.

---

## Demo data

- **1000 vehicles.** 30 are in maintenance.
- **19 cars are rented.** They have bookings dated around the day you load the data.
- **Customers:** CUST-001 (Alex Morgan) and CUST-002 (Jordan Lee). Jordan owns the seeded bookings.

### Signing in

Browsing cars doesn't need an account. Reserving, **My Bookings** and **Account** ask you to sign in first.

- **Demo account:** driver's license `VA-T12345678`, last name `Morgan`. Or click **Use demo account** on the sign-in form.
- **Create account** makes a new customer. You're signed in straight away.
- The browser remembers who is signed in until you click **Sign out**.

This is a demo sign-in with no password. It identifies a customer but doesn't secure the account.

---

## Mac / Linux

The steps are the same, except:

| Windows PowerShell | Mac / Linux |
|---|---|
| `Get-Content db\schema.sql -Raw \| docker exec -i carrental-mysql mysql -uroot -pcarrental` | `docker exec -i carrental-mysql mysql -uroot -pcarrental < db/schema.sql` |
| `python -m venv .venv` | `python3 -m venv .venv` |
| `.\.venv\Scripts\python ...` | `.venv/bin/python ...` |
| `$env:DB_PASSWORD = "carrental"` | `export DB_PASSWORD=carrental` |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Access denied for user 'root'` | Set `$env:DB_PASSWORD` in the backend terminal. |
| `Can't connect to MySQL server on 'localhost:3306'` | MySQL isn't running. Run `docker start carrental-mysql` (and open Docker Desktop first). |
| `Unknown database 'CarRentalDB'` | Load the database. See [step 2](#2-start-mysql-and-load-the-database). |
| `docker: ... port is already allocated` (3306) | You already have MySQL installed and running. Stop it, or use **Option B** instead of Docker. |
| `Address already in use` / port 5000 busy | An old backend is still running. Close it or press Ctrl+C in its terminal. |
| Find a Car shows 0 vehicles | The backend isn't running or can't reach MySQL. Check Terminal 1 for errors. |
| `error during connect ... dockerDesktopLinuxEngine` | Docker Desktop isn't running. Open it and wait for it to start. |
| `ModuleNotFoundError: No module named 'flask'` | Use `.\.venv\Scripts\python`, not plain `python`, or redo [step 3](#3-install-the-backend-packages). |

---

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/vehicles` | All vehicles; `availability` is worked out from bookings |
| GET | `/api/vehicles/<id>` | One vehicle, plus `bookedDates` (current and upcoming bookings) |
| POST | `/api/customers` | Create an account (ID generated as the next `CUST-NNN`). Body: same four fields as PUT below |
| POST | `/api/sign-in` | Demo sign-in, no password. Body: `{"driversLicenseNumber", "lastName"}` (case-insensitive). Returns the customer, or 401 |
| GET | `/api/customers/<id>` | One customer |
| PUT | `/api/customers/<id>` | Update a customer. Body: `{"firstName", "lastName", "phoneNumber", "driversLicenseNumber"}` (all required) |
| GET | `/api/customers/<id>/bookings` | A customer's bookings with payment info |
| POST | `/api/bookings` | Create a booking + pending payment. Body: `{"customerId", "vehicleId", "startDate", "endDate"}` (dates `YYYY-MM-DD`) |
