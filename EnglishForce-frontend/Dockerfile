FROM node:22-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

COPY . .

# CRA mặc định 3000, nếu khác thì sửa lại
EXPOSE 3000


# Dev: bạn đang chạy "npm start"
CMD ["npm", "start"]
