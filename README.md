# QuickChat — API & Real-time Backend

Express and Socket.IO backend for the chat application. The server routes include authentication, messages, groups, conversations, notifications, tasks, polls, friends, posts, communities, events and other modules.

## Project structure

- `src/` — Application source

## Run locally

Install Node.js and npm. Use the repository's existing lockfiles and configure any required services before starting.


```bash
git clone https://github.com/sumitkshatrya/Chat-App-backend.git
cd Chat-App-backend
```
### Application


```bash
npm install
npm run dev
```
### Configuration

Configure the local backend environment based on the service initialization and configuration modules. Use a development MongoDB database, a unique local signing secret where JWT is used, and sandbox credentials for third-party integrations. Do not copy production credentials into the project or commit local `.env` files.

## Technology

`express` · `mongoose` · `socket.io` · `cloudinary` · `jsonwebtoken`

## Verification

Run the API with a development database; verify authentication and messaging with test accounts before exercising other routes. Pair with [Chat-App-frontend](https://github.com/sumitkshatrya/Chat-App-frontend).

The commands above are defined by the repository. Build and runtime results should be checked in the target environment before deployment.

## Maintenance

Keep changes focused, document configuration requirements, and follow the [commit and review conventions](https://github.com/sumitkshatrya/sumitkshatrya/blob/main/CONTRIBUTING.md). Report reproducible bugs through the repository's issue tracker without including credentials or personal data.
