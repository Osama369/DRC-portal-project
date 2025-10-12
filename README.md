# Digital Rashan Card - Digital Subsidy Distribution Platform

Digital Rashan Card is a comprehensive digital platform that connects citizens, government/NGOs, and local kiryana stores to streamline rashan distribution. The platform enables transparent, efficient, and accountable distribution of government-funded rashan through partner retailers.

## 🎯 Overview

A digital subsidy distribution platform that connects three key stakeholders:

- **Admin Panel** → Manage and onboard kiryana stores as "partner retailers"
- **Retailer Portal** → Kiryana stores can register citizens and process transactions
- **Citizen Portal** → Citizens can check subsidy quotas and redeem at partner stores

## 🔑 How It Works

### 1. Kiryana Onboarding
- Store owners apply for retailer accounts on Digital Rashan Card
- Admin verifies and approves them as official partners

### 2. Citizen Registration  
- Citizens visit their nearest partner store with CNIC
- Retailer registers them in the system (linked to CNIC + location)

### 3. Subsidy Redemption
- Citizens log into the web portal to check monthly quota
- They purchase ration from registered kiryana stores
- Quota is deducted from their account in real-time

### 4. Transparency
- Every transaction is logged in real-time
- Government/NGOs can monitor subsidy usage and distribution

## 🚀 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Routing**: React Router v6
- **Icons**: Lucide React
- **Backend**: Supabase (planned)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

<<<<<<< HEAD
## Supabase setup

Create a `.env` file at the project root (copy `.env.example`) with your Supabase project values:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=public-anon-key
VITE_SUPABASE_STORAGE_BUCKET=documents
```

The project includes a small Supabase wrapper at `src/lib/supabaseClient.ts`. It initializes the client from the Vite env vars and exports helpers for uploads and retrieving public URLs. Example usage:

```ts
import supabase, { uploadToDefaultBucket, getPublicUrl } from './src/lib/supabaseClient';

// upload file
const publicUrl = await uploadToDefaultBucket('applications/user-123/cnic.png', file);

// get public URL for an existing file path
const url = getPublicUrl('documents', 'applications/user-123/cnic.png');
```

Do not commit your `.env` file. Use Supabase Storage for documents and Supabase Auth for user management in production.
=======


📦 Table Definitions (Summary)
users

id (PK, UUID)

full_name

email, phone, password

role (enum: admin, retailer, citizen)


retailers

id (PK, UUID)

user_id (FK → users.id)

store_name, address, city

verified (boolean)

citizens

id (PK, UUID)

user_id (FK → users.id)

cnic (unique)

address, city

registered_by (FK → retailers.id)

subsidy_quota

id (PK, UUID)

citizen_id (FK → citizens.id)

month_year (YYYY-MM)

total_quota (numeric)

remaining_quota (numeric)

transactions

id (PK, UUID)

citizen_id (FK → citizens.id)

retailer_id (FK → retailers.id)

amount (numeric, how much quota used)

transaction_time (timestamp)
>>>>>>> 3effd1741b923bab826be5014a1ce0a6f15106aa
