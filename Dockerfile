FROM node:20-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy dependency files first to leverage Docker layer caching
COPY package*.json ./

# Install only production dependencies (no jest, nodemon, etc.)
RUN npm install --omit=dev

# Copy the rest of your application code
COPY . .

# Expose the API port
EXPOSE 3000

# Start the application
CMD ["npm", "start"]