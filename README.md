# 🍕 FoodView

A role-based food discovery and online ordering application that allows customers to discover food through short, vertically scrollable videos similar to Instagram Reels.

## 📖 Overview

FoodView connects food lovers with nearby restaurants through an engaging video-first experience. Customers can explore dishes, save favorites, place orders, and collect them directly from restaurants. Restaurant owners can manage their operations, upload food videos, track orders, and grow their business.

## ✨ Features

### Customer Role
- **Bites** - Discover food through short vertical videos (Instagram Reels style)
- **Explore** - Browse nearby restaurants and dishes
- **Saved** - Keep track of favorite dishes
- **Cart** - Add items and place orders
- **Profile** - Manage account and preferences

### Food Partner Role
- **Overview** - Dashboard with key metrics
- **Orders** - Receive and manage customer orders in real-time
- **Dishes** - Upload food videos and manage menu items
- **Reviews** - View and respond to customer feedback
- **Earnings** - Track revenue and financial analytics
- **Settings** - Manage restaurant profile and operations

## 🛠️ Tech Stack

### Frontend
- **React.js** - UI library
- **Tailwind CSS** - Utility-first CSS framework
- **Zustand** - State management
- **Vite** - Build tool and dev server

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **PostgreSQL** - Relational database
- **Prisma ORM** - Database toolkit
- **Socket.IO** - Real-time communication

### Third-Party Services
- **ImageKit** - Media storage and optimization
- **Razorpay** - Payment gateway

## 📁 Project Structure

```
food-view/
├── frontend/           # React.js frontend application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── stores/     # Zustand state management
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── public/
│   └── package.json
│
├── backend/            # Node.js + Express backend
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.js
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd food-view
```

2. **Install Frontend Dependencies**
```bash
cd frontend
npm install
```

3. **Install Backend Dependencies**
```bash
cd ../backend
npm install
```

4. **Environment Configuration**

Create `.env` file in the `backend` directory:
```env
# Server
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL="postgresql://username:password@localhost:5432/foodview"

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=7d

# ImageKit
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Client URL
CLIENT_URL=http://localhost:5173
```

Create `.env` file in the `frontend` directory:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

5. **Database Setup**
```bash
cd backend
npx prisma generate
npx prisma migrate dev
```

6. **Run the Application**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 🗄️ Database Schema

The application uses PostgreSQL with Prisma ORM. Key models include:

- **User** - Customer and Food Partner accounts
- **Restaurant** - Restaurant profiles and information
- **Dish** - Menu items with video content
- **Order** - Customer orders and status
- **Cart** - Shopping cart items
- **Review** - Customer ratings and feedback
- **Payment** - Transaction records

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Dishes
- `GET /api/dishes` - Get all dishes (with filters)
- `GET /api/dishes/:id` - Get single dish
- `POST /api/dishes` - Create new dish (Food Partner only)
- `PUT /api/dishes/:id` - Update dish (Food Partner only)
- `DELETE /api/dishes/:id` - Delete dish (Food Partner only)

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/status` - Update order status (Food Partner only)

### Restaurants
- `GET /api/restaurants` - Get all restaurants
- `GET /api/restaurants/:id` - Get restaurant details
- `PUT /api/restaurants/:id` - Update restaurant (Food Partner only)

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/:id` - Update cart item
- `DELETE /api/cart/:id` - Remove cart item

## 🔌 Real-Time Features

Socket.IO is used for real-time functionality:

- **Order Notifications** - Instant order updates for restaurants
- **Order Status Updates** - Real-time status changes for customers
- **Live Order Tracking** - Track order preparation and readiness

## 💳 Payment Integration

Razorpay is integrated for secure online payments:

1. Customer adds items to cart
2. Proceeds to checkout
3. Razorpay payment gateway opens
4. Payment verification on backend
5. Order confirmation sent to restaurant

## 📱 Responsive Design

The application is fully responsive and works seamlessly across:
- Desktop (1024px and above)
- Tablet (768px - 1023px)
- Mobile (below 768px)

## 🎥 Video Feature

Food videos are stored and optimized using ImageKit:
- Automatic video compression
- Adaptive bitrate streaming
- Thumbnail generation
- Fast CDN delivery

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected API routes
- Input validation and sanitization
- CORS configuration
- SQL injection prevention via Prisma

## 🧪 Testing

```bash
# Run frontend tests
cd frontend
npm test

# Run backend tests
cd backend
npm test
```

## 📦 Deployment

### Frontend Deployment (Vercel/Netlify)
1. Build the frontend: `npm run build`
2. Deploy the `dist` folder
3. Set environment variables

### Backend Deployment (Railway/Render/Heroku)
1. Set up PostgreSQL database
2. Set environment variables
3. Run migrations: `npx prisma migrate deploy`
4. Deploy the backend application

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- Inspired by Instagram Reels and food delivery platforms
- Built with modern web technologies
- Designed for seamless user experience

## 📞 Support

For support, email support@foodview.com or join our Slack channel.

---

Made with ❤️ by the FoodView Team
