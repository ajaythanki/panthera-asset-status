# Asset Status Service

[![Tests](https://github.com/ajaythanki/panthera-asset-status/actions/workflows/tests.yml/badge.svg)](https://github.com/ajaythanki/panthera-asset-status/actions/workflows/tests.yml)

Tracks vehicles, generators and radios, and works out whether each one is OK, Warning or Critical.

**Live link:** https://panthera-asset-status.onrender.com

Passwords of the `admin`, `operator` and `viewer` users are in the submission email. The free server sleeps after 15 minutes, so the first page can take about a minute to open.

## Features

- REST API that accepts readings: asset ID, type, location, fuel, last service date and fault codes
- Rules engine, with rules in a JSON file that an admin can change with the API
- Viewer can only read, operator can also add and update assets, and admin can also change the rules
- Audit log of every change: who changed what, and when
- Dashboard with assets by status, and filters for status and type
- Seed script with 50 made up assets
- All the tests run on GitHub after every push

**Backend:** Node.js, TypeScript, Express, MongoDB
**Frontend:** React, TypeScript, Material UI, React Query, Redux Toolkit
**Tests:** Vitest, Supertest, Testing Library

## Run it with Docker

Only Docker is needed.

```bash
git clone https://github.com/ajaythanki/panthera-asset-status.git
cd panthera-asset-status
cp .env.example .env
```

Fill the four empty values in `.env`:

| Name | Value |
| --- | --- |
| `JWT_SECRET` | At least 32 characters, can be created with `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | At least 8 characters |
| `OPERATOR_PASSWORD` | At least 8 characters |
| `VIEWER_PASSWORD` | At least 8 characters |

Then start it:

```bash
docker compose up -d --build
```

Open http://localhost:8080 and login as `admin`, `operator` or `viewer`. The users and 50 assets are added on the first start.

- Use another port: change `PORT` in `.env`
- Stop it: `docker compose down`
- Stop it and delete all the data: `docker compose down -v`

## Run the tests

Needs Node.js 22. The first backend run downloads a small MongoDB for the tests.

```bash
cd backend
npm install
npm test
```

```bash
cd frontend
npm install
npm test
```

## Run it for development

MongoDB has to run as a replica set, because the audit log needs transactions. This starts one with Docker:

```bash
docker run -d --name asset-mongo -p 27017:27017 mongo:8.0 --replSet rs0
docker exec asset-mongo mongosh --quiet --eval 'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })'
```

Start the backend on port 8080. Fill `JWT_SECRET` and the three passwords in `.env` before the seed.

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Start the frontend in another terminal, then open http://localhost:5173.

```bash
cd frontend
npm install
npm run dev
```

## Change the rules

The app starts with the rules in `backend/config/rules.json`. Admin can update them or add new ones with the API, and these are saved in the database. If the database has a rule with the same `id`, it is used instead of the rule in the file.

This changes the fuel warning from 25% to 30%. Login as `admin` first:

```
PUT /api/rules/fuel-low
```


```json
{
  "field": "fuelPercent",
  "operator": "lessThan",
  "value": 30,
  "status": "Warning",
  "message": "Fuel is below 30%"
}
```

- `field` can be `fuelPercent`, `daysSinceService` or `faultCodeCount`
- `operator` can be `lessThan` or `greaterThan`
- `status` can be `Warning` or `Critical`

All the assets are checked again with the new rule, without a restart. The change is saved in the audit log.

The file can also be changed, for example before the first install. Then restart the app with `docker compose restart app`. The server does not start if a rule in the file is wrong.

If more than one rule matches, the most serious one sets the status, and all the reasons are shown.

## API

All the requests are in `postman_collection.json`. Import it in Postman, fill the passwords in its variables, and login first.

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Anyone | Login with `username` and `password` |
| POST | `/api/auth/logout` | Anyone | Logout |
| GET | `/api/auth/me` | All roles | Logged in user |
| GET | `/api/assets?status=&type=&page=&limit=` | All roles | List of assets, and count of every status |
| GET | `/api/assets/:id` | All roles | One asset |
| POST | `/api/assets` | Operator, admin | Add an asset |
| PUT | `/api/assets/:id` | Operator, admin | Update an asset with a new reading |
| GET | `/api/rules` | All roles | Rules that are used now, and if they come from the file or database |
| POST | `/api/rules` | Admin | Add a rule |
| PUT | `/api/rules/:id` | Admin | Update a rule |
| GET | `/api/audit-logs?assetId=&page=&limit=` | All roles | Changes, newest first |

Example of a reading:

```json
{
  "assetId": "VEH-101",
  "type": "vehicle",
  "location": { "latitude": 21.15, "longitude": 79.09 },
  "fuelPercent": 22,
  "lastServiceDate": "2026-12-01",
  "faultCodes": []
}
```

## Good to know

- "Service overdue by more than 90 days" is read as: last service was more than 90 days ago, because readings do not have a next service date.
- A service can become overdue without a new reading, so all the statuses are checked again every hour. These changes are saved in the audit log as `system`.
- Radios have no fuel, so `fuelPercent` is their battery level.
- Asset and its audit log entry are saved in one transaction, so a change can not be saved without its log.
- Login token is in an HttpOnly cookie, so scripts in the page can not read it.
- Login is blocked for 15 minutes after 10 wrong passwords.
- Rules of the file always work, even with an empty database. Only the rules changed by an admin are saved in the database.

## Architecture note

One server runs the app and the database. A reading comes to the API, it is validated, the rules engine gives it a status, and it is saved with an audit log entry. The dashboard uses the same API.

### 1. Running offline on the customer's own servers

The customer installs the app on one server inside their building. Other computers open it in a browser over the local network, so they need no internet and no installation. I thought about a desktop app with Electron, but then every computer has to be installed and updated.

Docker makes this possible, because Node.js, the app and MongoDB can be packed into one file:

```bash
# On a computer with internet
docker compose build
docker compose pull mongo
docker save asset-status mongo:8.0 | gzip > asset-status.tar.gz

# On the customer's server
docker load -i asset-status.tar.gz
docker compose up -d --no-build --pull never
```

The file goes to the server on a USB drive, with `docker-compose.yml`, `.env` and `backend/config`. An update is done the same way, after a backup with `mongodump`. I tested the install, backup and restore on a Docker network with no internet.

Before a real customer uses it, I would remove the sample assets from the seed and add https.

### 2. Data from several source systems

A customer can have one system for fuel, another for service dates and another for radios, and each one has its own format. I would write a small adapter for each system. It converts the data to our reading format, for example 30 litres in a 60 litre tank becomes 50%. After that, validation and rules are the same for every system.

I would start with CSV and Excel import, because most systems can export a file. Correct rows are saved, and wrong rows are shown with the reason.

Two things have to be added first: matching the ID of each system with our asset ID, and saving the time and source of every value, so an old value never replaces a newer one.

### 3. Scale to 10,000 assets

One server is enough. I tested with 10,000 assets on my computer, and the last page of the list opens in 20 ms, because the list has paging and an index.

The slow part is the status check that runs every hour. It takes 0.15 seconds when nothing changed, but 62 seconds if every asset changed, because they are saved one by one. So I would first save them in groups. After that I would archive old audit logs, because they grow every day and assets do not.

### 4. Next 4 weeks with 3 interns

| Week | Intern 1: backend | Intern 2: frontend | Intern 3: testing and deployment |
| --- | --- | --- | --- |
| 1 | Postman collection, then CSV import API | Import page with sample data | Offline install script and guide |
| 2 | Excel import, match IDs of other systems | Show wrong rows, connect page to the API | Test the import from start to end |
| 3 | First adapter | Asset details page | Backup, and a test with 10,000 assets |
| 4 | Save in groups, archive old audit logs | Page to change the rules | Full install on a clean computer |

The Postman collection is made first, so the frontend does not wait for the backend. I would do the design and security work, review every pull request, and merge only when the tests pass. With 2 interns, they share the third column, and the adapter and rules page move to later.

## How I used AI

I used Claude Code for this project. It wrote most of the code, and the tests, Docker files, CI file and the text of this README, one step at a time.

What I did:

- Read almost all the files of every step before committing them.
- Asked for the admin role and the rules API, where a rule of the database is used first and the JSON file is the fallback.
- Built the filter by asset type, in the API and on the dashboard. Claude Code reviewed it, and added the tests.
- Gave the main ideas for the architecture note: one server on the local network, CSV and Excel import, Postman collection, and how to split the work between interns. Claude Code corrected them and added the part about 10,000 assets.
- Created the database on MongoDB Atlas and the live server on Render, and added the data.
- Tested the live site as all three users, and the rules API with Postman.

All the assets are made up, no real data is used.
