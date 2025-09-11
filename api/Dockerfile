FROM node:24-alpine

# Set working directory
WORKDIR /usr/src/app

# Set environment variable for colored output
ENV FORCE_COLOR=1

# Copy package.json and yarn.lock
COPY package.json yarn.lock ./

# Install dependencies
RUN yarn install --frozen-lockfile

# Copy source code
COPY . .

# Build the NestJS app
RUN yarn build

# Expose port (default NestJS port)
EXPOSE 3000

# Start the application
CMD ["yarn", "start:prod"]