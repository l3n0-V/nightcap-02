# NIGHTCAP system design

## Product concept

NIGHTCAP helps someone decide what cocktail to make next. A taste profile of preferred spirits and flavors guides discovery. Users can search by name, read recipes, and save a personal shortlist. The app serves one user per database.

## User flows

1. **First visit.** Discover introduces the app and shows classic recipes. The user can open a recipe, search the menu, or select **Set my palate**.
2. **Personalize.** On My Palate, the user selects any combination of spirits and flavors and presses **Save my palate**. React sends the selections to Express, which writes them to SQLite. **See my picks** returns to Discover, where the saved choices determine the recommendation order.
3. **Find a recipe.** The search field queries TheCocktailDB by name. Opening a result loads the recipe by cocktail ID. **Back to Discover** restores the search query.
4. **Keep a favorite.** A heart button saves the cocktail from a card or recipe. Favorites shows saved cocktails and provides recipe links and removal controls. A fresh page load retrieves saved data from Express.

## Architecture

```mermaid
flowchart LR
    User[User] --> React[React and React Router]
    React -->|Axios over HTTPS| CocktailDB[TheCocktailDB v1]
    CocktailDB -->|Recipe data and ingredient filters| React
    React -->|Rank recipes in the browser| Picks[Recommendations]
    React -->|Axios to /api through the Vite proxy| Express[Express API]
    Express -->|Parameterized queries| SQLite[(SQLite file)]
```

The frontend is a Vite and TypeScript application with a shared navigation bar, attribution footer, and application state for the saved profile and favorites. React Router maps four page components. `CocktailCard` combines a recipe link, photo, description, and favorite toggle. `Status` provides a consistent loading, empty, and error display. The browser uses separate Axios clients for TheCocktailDB and NIGHTCAP’s own API.

Express listens on the local machine. The Vite proxy lets the local frontend call `/api` on the same browser origin. `server.js` validates request data and returns JSON. `database.js` creates the SQLite tables and prepares queries at startup. Favorites store enough metadata to display the collection independently of the recipe service.

## REST endpoints

| Method and path | Input | Successful response |
| --- | --- | --- |
| `GET /api/health` | None | `200` with `{ "status": "ok" }` after checking SQLite |
| `GET /api/profile` | None | `200` with `{ "spirits": [], "flavors": [] }` or saved choices |
| `PUT /api/profile` | `spirits` and `flavors` arrays | `200` with the stored profile |
| `GET /api/favorites` | None | `200` with favorite records, newest first |
| `POST /api/favorites` | String `id`, `name`, optional HTTPS `imageUrl` from TheCocktailDB | `201` with the new favorite or `200` with the existing favorite |
| `DELETE /api/favorites/:id` | Numeric cocktail ID as a route parameter | `204` with an empty body |

Favorite records contain `id`, `name`, `imageUrl`, and `createdAt`. Invalid inputs return `400`, oversized JSON returns `413`, unknown routes return `404`, and unexpected server errors return `500`. The API validates spirits and flavors against the available selections and uses the cocktail ID as the unique favorite key.

## Database schema

| Table | Column | Type and role |
| --- | --- | --- |
| `taste_profile` | `id` | `INTEGER` primary key fixed to `1` |
| `taste_profile` | `preferred_spirits` | `TEXT`, JSON array |
| `taste_profile` | `preferred_flavors` | `TEXT`, JSON array |
| `favorites` | `cocktail_id` | `TEXT` primary key, TheCocktailDB ID |
| `favorites` | `name` | `TEXT`, display name |
| `favorites` | `image_url` | Nullable `TEXT`, provider photo URL |
| `favorites` | `created_at` | `TEXT`, defaults to SQLite’s timestamp at insertion |

## Recommendation rules

1. Request the free ingredient filter for each selected spirit. Whiskey uses Whiskey, Bourbon, and Scotch to account for naming differences in the provider’s data. With no selected spirits, use known classic recipe IDs and fetch their live details.
2. Cycle through the selected spirits’ lists, skip duplicate IDs, and stop after 12 unique candidates. If the filters produce fewer than six, add verified classic recipe IDs for those spirits within the same cap. Fetch live details for every candidate, and check the recipe’s ingredients for the selected spirit. A bounded, in-memory cache reuses ingredient lists and details during the browsing session.
3. Compare ingredient names case-insensitively. Sugar and syrups suggest **Sweet**, lemon and lime suggest **Sour**, bitters and Campari suggest **Bitter**, and pineapple, orange, cranberry, and similar fruit ingredients suggest **Fruity**. Dry vermouth or a short, unsweetened spirit-forward recipe suggests **Dry**. These rules approximate flavor based on available data.
4. Give two points per matched flavor and one point per matched spirit. Sort by score and show up to six results. Keep candidate order when scores tie and list the matched preferences on the relevant cards.
5. Show available results and indicate if any requests failed. Give the user a retry action when the service is unavailable. Search and recipe pages also have loading, empty, and error states.

## Visual layout for the Figma mockup

| Page | Desktop layout | Mobile layout |
| --- | --- | --- |
| **Discover** `/` | Shared navigation, a two-column hero with the tagline and actions beside a featured Old Fashioned photograph, then the collection heading, search, and three-column recipe grid | Stacked hero with photo below the actions, full-width search, and two-column cards |
| **My Palate** `/profile` | Large heading and introduction above a bordered form with two groups of selectable chips. A bottom action row holds the save button and success link. | Choices wrap within each group. Actions can wrap below the groups. |
| **Favorites** `/favorites` | Page heading above the shared card grid. With an empty collection, a centered panel offers a link to Discover. | Two-column cards and a compact empty panel |
| **Recipe** `/cocktail/:id` | Back link above a large photo on the left. The right column contains the name, glassware, save control, ingredients with aligned measurements, and preparation. | Back link, image, and recipe content in a single column |

Use forest green `#142820` for the main background, darker green `#11231c` for the masthead and secondary surfaces, and `#1a3027` for raised panels. Warm ivory `#f5ebdd` carries the main text. Muted gold `#c5a46d` marks primary actions, selected states, and accents. **Cormorant Garamond** gives headings the character of a cocktail menu. **DM Sans** keeps navigation, measurements, and supporting text legible. Photographs come from TheCocktailDB and thin borders define sections and cards.

Include a first-visit Discover screen, a populated Discover screen, selected and saved palate states, a recipe, and both empty and populated Favorites states in the Figma mockup. The mockup is a separate design submission. [APImagination design requirements](https://fullstackdecal.com/docs/Assignments/Projects/APImagination#requirements--submission--grading)
