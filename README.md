# ATF Team Warmup Web App
 A simple to-do list web app with user accounts. To take a small, well-understood product from an empty repo to a live, public URL that works for real users.

# Warm Up Exercise Overview
## Technical Stack
The application utilizes a modern JavaScript stack designed for speed and reliability:
- **Framework:** Next.js 14 (App Router) for full-stack capabilities and server-side rendering.
- **Database:** PostgreSQL (hosted on Neon) for structured, persistent data storage.
- **ORM:** Prisma for type-safe database interactions.
- **Authentication:** Clerk to handle secure sessions, password hashing, and user isolation.
- **Styling:** Tailwind CSS for responsive design.

## Online Deployment
The app is deployed on **Vercel**, which provides automatic HTTPS and seamless integration with the Next.js stack. This ensures the app remains live and accessible during the judging period without requiring complex server management.
The access link is:

## Implementation Details
### Authentication & Security
Clerk was selected as the authentication provider to ensure robust security without reinventing the wheel. It handles password hashing and session management automatically. The app leverages Next.js middleware and API route guards to ensure that:
- Logged-out visitors are redirected to the login page.
- User data is strictly isolated; one user cannot read or modify another's data via direct API requests.

### Data Architecture
To satisfy the requirement that data is stored on the server (and not just the browser), the application uses an **API Route architecture**.
- **Server:** Handles all database mutations (CRUD) and queries via `app/api/lists` and `app/api/items` routes.
- **Client:** React components consume this data via `fetch()` calls or Next.js data fetching.
- **Isolation:** Every database query includes a check for the current authenticated `userId`, ensuring data privacy.

### Features Implemented
- **Lists:** Users can create, rename, and delete lists. The UI displays only the current user's lists.
- **Items:** Users can add text, toggle completion status, and delete items.
- **UI/UX:** Done items are visually distinct (strikethrough) and moved to the bottom. A live counter tracks open items for each list.

## Local Setup Instructions
To run the application locally, follow these steps:

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd todo-app
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Configure Environment Variables:**
    Create a `.env.local` file in the root directory and paste the following variables (obtained from your database provider and Clerk dashboard):
    ```env
    DATABASE_URL="postgresql://..."
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
    CLERK_SECRET_KEY="sk_test_..."
    ```

4.  **Run the development server:**
    ```bash
    npm run dev
    ```

5.  **Database Setup:**
    Run `npx prisma migrate dev` once to initialize the database schema if it is empty.
    