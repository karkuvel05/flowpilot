# FlowPilot

Build and run ordered text workflows in Next.js. Start with meeting notes, contact extraction or a task list. Runs are manual. The demo uses local sentence ranking and sends no data to an AI provider.

## Start

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` on port 3000. For a production build run `npm run build && npm start` instead.

Select **Run demo** to try the app without signing up. Select a template, create an account, edit the input and steps, then choose **Run**. **Save workflow** stores the current input and steps. The dashboard shows the latest 30 successful outputs. Deleting a workflow keeps its history.

## Configuration

- SQLite initializes automatically in flow.sqlite. Set FLOW_DB to an absolute path on a persistent writable volume for hosting. Use one Node server with durable storage. Ephemeral serverless deployments need a database migration.
- Optionally set OPENAI_API_KEY in the server environment and restart. The Ask OpenAI action sends its instructions and current step input to the Responses API using gpt-4.1-mini. Usage can incur charges for every user.
- For private evaluation. Before opening registration publicly, add rate limits and user quotas, email verification and password recovery. Use HTTPS with a trusted proxy setting X-Forwarded-Proto. Restrict access to database files and define backup and retention policies. Inputs and outputs are stored in plaintext.

## Checks

Run `npm test` for engine tests. With the app running on port 3000, run `node smoke.mjs` for the Chromium journey. Set CHROME if Chromium is outside /usr/bin/chromium. Use a disposable test database because the smoke test registers a new account.
