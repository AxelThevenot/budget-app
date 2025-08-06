# Use a slim Node.js runtime as the base image
FROM node:20-slim

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json first
# This leverages Docker's caching mechanism.
COPY package*.json ./

# Install app dependencies
RUN npm install --only=production

# Now, copy the rest of the application source code
COPY . .

# --- VERIFICATION STEP ---
# We will keep this to be absolutely certain.
RUN echo "--- Verifying contents of public/js ---" && ls -l public/js

# Expose the port the app runs on
EXPOSE 8080

# The command to run the application
CMD [ "node", "server.js" ]
