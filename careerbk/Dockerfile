FROM php:8.4-fpm

# Set common PHP settings
RUN echo "upload_max_filesize=200M" > /usr/local/etc/php/conf.d/uploads.ini && \
    echo "post_max_size=200M" >> /usr/local/etc/php/conf.d/uploads.ini && \
    echo "memory_limit=1024M" >> /usr/local/etc/php/conf.d/uploads.ini

# Install system dependencies
RUN apt-get update && apt-get install -y git curl libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev libonig-dev libxml2-dev zip unzip libpq-dev libicu-dev libzip-dev nodejs npm chromium fonts-liberation libnss3 libasound2

# Clear cache
RUN apt-get clean && rm -rf /var/lib/apt/lists/*

# Tell Puppeteer to use the installed Chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

# Install puppeteer
RUN npm install -g puppeteer

# Install PHP extensions
RUN docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp && \
    docker-php-ext-install pdo_pgsql mbstring exif pcntl bcmath intl zip gd

# Install Phpredis extension
RUN pecl install redis && docker-php-ext-enable redis

# Install Composer
RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/bin --filename=composer

# Set working directory
WORKDIR /var/www/html

# Create folders and set permissions (ensure storage and cache exist in the image tier)
RUN mkdir -p storage/framework/{sessions,views,cache} bootstrap/cache && \
    chown -R www-data:www-data storage bootstrap/cache

# Default command