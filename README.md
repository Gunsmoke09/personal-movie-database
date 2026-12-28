# Personal Movie Database

A full-stack web app for tracking films you have watched and want to watch. It was deployed on an Ubuntu server behind a Caddy reverse proxy.

## Deployment

Caddy serves the built React app and passes API requests to the Node.js server, so both run on one domain. [Caddyfile.example](Caddyfile.example) shows a setup you can adapt.

The API also has:

- Rate limiting, with separate limits for signed-in and anonymous requests
- An access log for every request
- All secrets read from environment variables, so the OMDb key never reaches the browser

## Features

- Register and log in with JWT authentication
- Search OMDb and import films into a shared catalogue
- Keep a watch-later list with notes
- Mark films as watched with a rating, review and date
- Search, sort and page through your lists

## Built with

| Part | Tools |
|---|---|
| Frontend | React, Vite, Mantine, React Router |
| Backend | Node.js, Express, express-validator, Morgan |
| Database | MongoDB with Mongoose |
| Security | JWT, bcrypt, express-rate-limit |
| Web server | Caddy |

## Run it locally

You need Node.js 22, MongoDB and a free [OMDb API key](https://www.omdbapi.com/apikey.aspx).

```bash
cd server
npm install
cp .env.example .env
npm start
```

Fill in `server/.env` before you start the server. Then, in a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

## API

| Route | Purpose |
|---|---|
| `/api/auth` | Register and log in |
| `/api/movies` | Browse the catalogue, search OMDb and import films |
| `/api/usermovies` | Your imported films |
| `/api/watchlater` | Your watch-later list |
| `/api/watched` | Your ratings and reviews |

## About

Built for IFN666 at QUT. Film data comes from [OMDb](https://www.omdbapi.com/).
