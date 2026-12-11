# NIGHTCAP.
Developed for Project 2 of the Full Stack Development DeCal at UC Berkeley, Fall 2026.

**Good taste. Better cocktails.** NIGHTCAP is a single-user cocktail discovery app where you can set a taste profile, discover cocktails based on your palette, and keep your favorite recipes in one place. 

## Features

- **Discover** starts with classics and ranks recipes based on your saved spirit and flavor preferences. You can also search the TheCocktailDB at any time
- **My Palate** lets you pick multiple spirits and flavors, save them, and revisit them later.
- **Favorites** your page of saved cocktail recipes. 
- **Recipes** shows the cocktail and it's recipe in its entirety. 

## Run locally

Install **Node.js 24 or newer** and npm. This project was developed with Node.js 24.11.0 and npm 11.6.1 on Windows. Open two terminals at the repository root.

**Terminal 1 — Express API and SQLite**

```powershell
cd backend
npm.cmd ci
npm.cmd run dev
```

**Terminal 2 — React frontend**

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Use `npm` in place of `npm.cmd` on macOS or Linux. Open [NIGHTCAP](http://localhost:5173) or check the [API health endpoint](http://127.0.0.1:3001/api/health). The Vite proxy sends the app’s `/api` requests to Express on port 3001. Keep both terminals running.

### Project checks

- Frontend: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build`
- Backend: `npm.cmd run check`

## Tech stack

- **Frontend:** React, TypeScript, Vite, React Router, Axios and CSS.
- **Backend:** Node.js, Express and SQLite.
- **API:** [TheCocktailDB](https://www.thecocktaildb.com/api.php) (free educational API).

Taste profiles and favorites are stored locally in SQLite and persist between sessions. Cocktail recipes and images are fetched directly from TheCocktailDB.

## Assignment requirements

- React with `useState` and `useEffect`
- Four pages using React Router
- External HTTPS API requests with Axios
- Express REST API
- Persistent SQLite database

## Design

The [system design](docs/system-design.md) and [Figma design assets](docs/figma/) cover the application architecture, database structure and visual identity.

Built for [APImagination](https://fullstackdecal.com/docs/Assignments/Projects/APImagination), UC Berkeley Full Stack Development DeCal, Fall 2026.