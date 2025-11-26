# Space Reservation System

A full-stack application for managing space reservations, built with a Go backend and a Next.js frontend.

## Features

- **Spaces Management**: Create and manage reservable spaces with capacity and location details.
- **Real-time Availability**: View and manage time slots with status tracking (available, reserved, blocked).
- **Reservation System**: Robust booking system supporting multi-hour reservations.
- **Automated LINE Notifications**: Integration with LINE Messaging API for automatic payment reminders and reservation status updates.
- **User Management**: User profiles and directory.
- **Modern UI**: Responsive interface built with Next.js and Tailwind CSS.
- **Robust Backend**: High-performance Go API with PostgreSQL database.

## Project Structure

- **[backend](./backend)**: RESTful API server written in Go.
- **[frontend](./frontend)**: User interface built with Next.js and Tailwind CSS.

## Tech Stack

### Backend
- **Language**: Go 1.23
- **Database**: PostgreSQL
- **Frameworks/Libraries**: Gorilla Mux, GORM

### Frontend
- **Framework**: Next.js 14
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Getting Started

### Prerequisites
- Go 1.23+
- Node.js 18+
- PostgreSQL 12+

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Setup environment variables and database (see [backend/README.md](./backend/README.md) for details).

3. Run the server:
   ```bash
   make run
   ```
   The server will start at `http://localhost:8080`.

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`.

## Documentation

For more detailed instructions, please refer to the specific documentation in each directory:
- [Backend Documentation](./backend/README.md)
- [Frontend Documentation](./frontend/README.md)
