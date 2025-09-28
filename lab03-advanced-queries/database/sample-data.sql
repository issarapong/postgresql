-- Lab 03: Sample Data for E-commerce Database

-- Insert categories
INSERT INTO categories (name, description, parent_id) VALUES
    ('Electronics', 'Electronic devices and gadgets', NULL),
    ('Computers', 'Laptops, desktops, and accessories', 1),
    ('Smartphones', 'Mobile phones and accessories', 1),
    ('Home & Garden', 'Home improvement and gardening', NULL),
    ('Books', 'Physical and digital books', NULL),
    ('Clothing', 'Apparel and fashion', NULL),
    ('Sports', 'Sports equipment and accessories', NULL),
    ('Gaming', 'Video games and gaming equipment', 1),
    ('Audio', 'Headphones, speakers, and audio equipment', 1),
    ('Cameras', 'Digital cameras and photography equipment', 1)
ON CONFLICT (name) DO NOTHING;

-- Insert users
INSERT INTO users (name, email, age, city, country) VALUES
    ('John Smith', 'john.smith@example.com', 32, 'Bangkok', 'Thailand'),
    ('Emma Wilson', 'emma.wilson@example.com', 28, 'Chiang Mai', 'Thailand'),
    ('Michael Brown', 'michael.brown@example.com', 35, 'Phuket', 'Thailand'),
    ('Sarah Davis', 'sarah.davis@example.com', 29, 'Bangkok', 'Thailand'),
    ('David Johnson', 'david.johnson@example.com', 41, 'Pattaya', 'Thailand'),
    ('Lisa Anderson', 'lisa.anderson@example.com', 26, 'Hat Yai', 'Thailand'),
    ('Robert Taylor', 'robert.taylor@example.com', 38, 'Khon Kaen', 'Thailand'),
    ('Jennifer White', 'jennifer.white@example.com', 33, 'Nakhon Ratchasima', 'Thailand'),
    ('William Garcia', 'william.garcia@example.com', 45, 'Bangkok', 'Thailand'),
    ('Amanda Martinez', 'amanda.martinez@example.com', 31, 'Chiang Rai', 'Thailand'),
    ('Kevin Lee', 'kevin.lee@example.com', 27, 'Ubon Ratchathani', 'Thailand'),
    ('Michelle Chen', 'michelle.chen@example.com', 24, 'Rayong', 'Thailand'),
    ('Christopher Wong', 'christopher.wong@example.com', 39, 'Bangkok', 'Thailand'),
    ('Jessica Kim', 'jessica.kim@example.com', 30, 'Phuket', 'Thailand'),
    ('Andrew Singh', 'andrew.singh@example.com', 36, 'Chiang Mai', 'Thailand')
ON CONFLICT (email) DO NOTHING;

-- Insert products
INSERT INTO products (name, description, price, category_id, stock_quantity, sku, brand, weight, dimensions, tags) VALUES
    ('Gaming Laptop Pro 15"', 'High-performance gaming laptop with RTX 4070, Intel i7, 16GB RAM', 45000.00, 2, 25, 'LAPTOP-GAMING-001', 'ASUS', 2.5, '{"width": 35.9, "height": 2.7, "depth": 25.9}', '{"gaming", "laptop", "high-performance", "RTX"}'),
    
    ('iPhone 15 Pro Max 256GB', 'Latest iPhone with A17 Pro chip, titanium design, and advanced camera system', 48900.00, 3, 50, 'IPHONE-15-PRO-256', 'Apple', 0.221, '{"width": 7.69, "height": 0.83, "depth": 16.0}', '{"smartphone", "iPhone", "premium", "5G"}'),
    
    ('Wireless Gaming Mouse', 'Professional wireless gaming mouse with RGB lighting and customizable buttons', 2500.00, 2, 100, 'MOUSE-GAMING-001', 'Logitech', 0.1, '{"width": 6.2, "height": 4.3, "depth": 12.5}', '{"gaming", "mouse", "wireless", "RGB"}'),
    
    ('Mechanical Keyboard RGB', '87-key mechanical gaming keyboard with Cherry MX switches and RGB backlighting', 4200.00, 2, 75, 'KEYBOARD-MECH-001', 'Corsair', 1.1, '{"width": 36.2, "height": 3.9, "depth": 16.7}', '{"gaming", "keyboard", "mechanical", "RGB"}'),
    
    ('Smart Watch Series 9', 'Advanced smartwatch with health monitoring, GPS, and cellular connectivity', 15900.00, 1, 80, 'WATCH-SMART-001', 'Apple', 0.038, '{"width": 4.1, "height": 1.09, "depth": 3.5}', '{"smartwatch", "health", "GPS", "Apple"}'),
    
    ('Wireless Earbuds Pro', 'Premium wireless earbuds with active noise cancellation and spatial audio', 8900.00, 9, 120, 'EARBUDS-PRO-001', 'Sony', 0.0054, '{"width": 2.1, "height": 2.4, "depth": 1.2}', '{"earbuds", "wireless", "noise-cancellation", "premium"}'),
    
    ('4K Gaming Monitor 27"', 'Ultra-HD gaming monitor with 144Hz refresh rate and HDR support', 18500.00, 2, 40, 'MONITOR-4K-001', 'Samsung', 5.9, '{"width": 61.3, "height": 36.1, "depth": 9.9}', '{"monitor", "4K", "gaming", "HDR"}'),
    
    ('Digital Camera DSLR', 'Professional DSLR camera with 24.2MP sensor and 4K video recording', 32000.00, 10, 30, 'CAMERA-DSLR-001', 'Canon', 0.765, '{"width": 14.7, "height": 11.0, "depth": 7.8}', '{"camera", "DSLR", "professional", "4K"}'),
    
    ('Gaming Headset 7.1', 'Surround sound gaming headset with noise-canceling microphone', 3200.00, 9, 85, 'HEADSET-GAMING-001', 'SteelSeries', 0.35, '{"width": 19.0, "height": 10.0, "depth": 21.0}', '{"gaming", "headset", "surround-sound", "microphone"}'),
    
    ('Portable SSD 1TB', 'Ultra-fast portable SSD with USB 3.2 and compact design', 5400.00, 2, 60, 'SSD-PORTABLE-001', 'Samsung', 0.051, '{"width": 8.5, "height": 0.9, "depth": 5.7}', '{"SSD", "portable", "storage", "USB3.2"}'),
    
    ('Bluetooth Speaker', 'Waterproof portable Bluetooth speaker with 20-hour battery life', 2800.00, 9, 95, 'SPEAKER-BT-001', 'JBL', 0.55, '{"width": 18.1, "height": 6.9, "depth": 6.8}', '{"speaker", "bluetooth", "waterproof", "portable"}'),
    
    ('Gaming Chair Ergonomic', 'Professional gaming chair with lumbar support and adjustable height', 12500.00, 4, 45, 'CHAIR-GAMING-001', 'Secretlab', 28.5, '{"width": 55.0, "height": 132.0, "depth": 53.0}', '{"gaming", "chair", "ergonomic", "adjustable"}'),
    
    ('Smartphone Android Flagship', 'Latest Android flagship with 108MP camera and 120Hz display', 25900.00, 3, 65, 'PHONE-ANDROID-001', 'Samsung', 0.196, '{"width": 7.1, "height": 0.89, "depth": 16.3}', '{"smartphone", "Android", "flagship", "108MP"}'),
    
    ('Tablet 11" Pro', 'Professional tablet with M2 chip and Apple Pencil support', 29900.00, 2, 55, 'TABLET-PRO-001', 'Apple', 0.466, '{"width": 24.76, "height": 0.59, "depth": 17.85}', '{"tablet", "pro", "M2", "Apple-Pencil"}'),
    
    ('Wireless Charger Stand', 'Fast wireless charging stand with cooling fan and LED indicator', 1200.00, 1, 150, 'CHARGER-WIRELESS-001', 'Anker', 0.24, '{"width": 10.0, "height": 12.0, "depth": 8.0}', '{"charger", "wireless", "fast-charging", "stand"}'),
    
    ('Home Security Camera', 'Smart security camera with night vision and motion detection', 4500.00, 4, 70, 'CAMERA-SECURITY-001', 'Ring', 0.34, '{"width": 5.4, "height": 9.7, "depth": 5.4}', '{"security", "camera", "smart", "night-vision"}'),
    
    ('Robot Vacuum Cleaner', 'Intelligent robot vacuum with mapping and app control', 15500.00, 4, 35, 'VACUUM-ROBOT-001', 'Roomba', 3.4, '{"width": 33.9, "height": 9.2, "depth": 33.9}', '{"vacuum", "robot", "smart", "mapping"}'),
    
    ('Electric Kettle Smart', 'Smart electric kettle with temperature control and WiFi connectivity', 3500.00, 4, 90, 'KETTLE-SMART-001', 'Xiaomi', 1.2, '{"width": 15.0, "height": 24.0, "depth": 20.0}', '{"kettle", "smart", "temperature-control", "WiFi"}'),
    
    ('Power Bank 20000mAh', 'High-capacity power bank with fast charging and multiple ports', 1800.00, 1, 180, 'POWERBANK-20K-001', 'Anker', 0.49, '{"width": 15.8, "height": 2.2, "depth": 7.4}', '{"powerbank", "20000mAh", "fast-charging", "portable"}'),
    
    ('Fitness Tracker', 'Advanced fitness tracker with heart rate monitor and GPS', 4900.00, 1, 110, 'FITNESS-TRACKER-001', 'Fitbit', 0.03, '{"width": 2.1, "height": 1.2, "depth": 3.6}', '{"fitness", "tracker", "heart-rate", "GPS"}')
ON CONFLICT (sku) DO NOTHING;

-- Insert orders
INSERT INTO orders (user_id, order_number, status, total_amount, shipping_address, payment_method, payment_status, order_date) VALUES
    (1, 'ORD-2024-001', 'delivered', 47500.00, '{"address": "123 Sukhumvit Rd", "city": "Bangkok", "postal_code": "10110", "country": "Thailand"}', 'credit_card', 'paid', '2024-01-15'),
    (2, 'ORD-2024-002', 'delivered', 61400.00, '{"address": "456 Nimman Rd", "city": "Chiang Mai", "postal_code": "50200", "country": "Thailand"}', 'bank_transfer', 'paid', '2024-01-18'),
    (3, 'ORD-2024-003', 'shipped', 28300.00, '{"address": "789 Patong Beach Rd", "city": "Phuket", "postal_code": "83150", "country": "Thailand"}', 'credit_card', 'paid', '2024-02-01'),
    (4, 'ORD-2024-004', 'processing', 15900.00, '{"address": "321 Silom Rd", "city": "Bangkok", "postal_code": "10500", "country": "Thailand"}', 'digital_wallet', 'paid', '2024-02-05'),
    (5, 'ORD-2024-005', 'delivered', 35400.00, '{"address": "654 Pattaya Beach Rd", "city": "Pattaya", "postal_code": "20150", "country": "Thailand"}', 'credit_card', 'paid', '2024-01-22'),
    (1, 'ORD-2024-006', 'delivered', 12300.00, '{"address": "123 Sukhumvit Rd", "city": "Bangkok", "postal_code": "10110", "country": "Thailand"}', 'credit_card', 'paid', '2024-02-10'),
    (6, 'ORD-2024-007', 'cancelled', 0.00, '{"address": "987 Hat Yai Rd", "city": "Hat Yai", "postal_code": "90110", "country": "Thailand"}', 'bank_transfer', 'refunded', '2024-02-12'),
    (7, 'ORD-2024-008', 'delivered', 8900.00, '{"address": "147 Khon Kaen Rd", "city": "Khon Kaen", "postal_code": "40000", "country": "Thailand"}', 'digital_wallet', 'paid', '2024-01-28'),
    (8, 'ORD-2024-009', 'pending', 44200.00, '{"address": "258 Nakhon Ratchasima Rd", "city": "Nakhon Ratchasima", "postal_code": "30000", "country": "Thailand"}', 'credit_card', 'pending', '2024-02-14'),
    (2, 'ORD-2024-010', 'delivered', 7400.00, '{"address": "456 Nimman Rd", "city": "Chiang Mai", "postal_code": "50200", "country": "Thailand"}', 'bank_transfer', 'paid', '2024-02-01')
ON CONFLICT (order_number) DO NOTHING;

-- Insert order items
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
    (1, 1, 1, 45000.00),  -- Gaming Laptop
    (1, 3, 1, 2500.00),   -- Gaming Mouse
    (2, 2, 1, 48900.00),  -- iPhone 15 Pro Max
    (2, 6, 1, 8900.00),   -- Wireless Earbuds
    (2, 15, 3, 1200.00),  -- Wireless Charger (3 units)
    (3, 13, 1, 25900.00), -- Android Smartphone
    (3, 11, 1, 2800.00),  -- Bluetooth Speaker
    (4, 5, 1, 15900.00),  -- Smart Watch
    (5, 8, 1, 32000.00),  -- DSLR Camera
    (5, 15, 2, 1200.00),  -- Wireless Charger (2 units)
    (5, 19, 1, 1800.00),  -- Power Bank
    (6, 7, 1, 18500.00),  -- 4K Monitor
    (8, 6, 1, 8900.00),   -- Wireless Earbuds Pro
    (9, 1, 1, 45000.00),  -- Gaming Laptop Pro
    (10, 10, 1, 5400.00), -- Portable SSD
    (10, 19, 1, 1800.00)  -- Power Bank
ON CONFLICT DO NOTHING;

-- Insert reviews
INSERT INTO reviews (product_id, user_id, rating, title, comment, is_verified_purchase, helpful_votes) VALUES
    (1, 1, 5, 'Excellent Gaming Performance', 'This laptop handles all the latest games at high settings. Great build quality and the RGB keyboard is beautiful!', true, 12),
    (2, 2, 4, 'Great iPhone but expensive', 'The camera quality is amazing and the titanium build feels premium. However, the price is quite steep.', true, 8),
    (3, 3, 5, 'Perfect for gaming', 'Very responsive and the RGB lighting is customizable. Great value for money!', false, 5),
    (6, 7, 5, 'Best earbuds I have ever used', 'The noise cancellation is incredible and the sound quality is top-notch. Battery life is excellent too.', true, 15),
    (7, 4, 4, 'Great monitor for gaming', 'Colors are vivid and the 144Hz makes gaming smooth. Only downside is it takes up quite a bit of desk space.', false, 7),
    (8, 5, 5, 'Professional quality camera', 'Perfect for photography enthusiasts. The image quality is outstanding and the 4K video is crisp.', true, 20),
    (1, 9, 4, 'Good laptop overall', 'Performance is great for gaming and work. Gets a bit hot during intensive gaming sessions.', true, 3),
    (5, 10, 5, 'Love this smartwatch', 'Health tracking is accurate and the battery lasts for days. The interface is intuitive and responsive.', true, 9),
    (11, 11, 4, 'Great sound quality', 'The bass is punchy and it is truly waterproof. Good for outdoor activities.', false, 6),
    (13, 12, 5, 'Android flagship at its best', 'The 108MP camera takes stunning photos and the 120Hz display is buttery smooth.', true, 11)
ON CONFLICT (product_id, user_id) DO NOTHING;

-- Insert wishlist items
INSERT INTO wishlist (user_id, product_id) VALUES
    (1, 7),  -- John wants 4K Gaming Monitor
    (1, 12), -- John wants Gaming Chair
    (2, 8),  -- Emma wants Digital Camera
    (3, 14), -- Michael wants Tablet Pro
    (4, 17), -- Sarah wants Robot Vacuum
    (5, 16), -- David wants Security Camera
    (6, 18), -- Lisa wants Smart Kettle
    (7, 1),  -- Robert wants Gaming Laptop
    (8, 2),  -- Jennifer wants iPhone
    (9, 13), -- William wants Android Phone
    (10, 20), -- Amanda wants Fitness Tracker
    (11, 5),  -- Kevin wants Smart Watch
    (12, 6),  -- Michelle wants Earbuds
    (13, 4),  -- Christopher wants Mechanical Keyboard
    (14, 9),  -- Jessica wants Gaming Headset
    (15, 10)  -- Andrew wants Portable SSD
ON CONFLICT (user_id, product_id) DO NOTHING;

-- Update statistics for better query planning
ANALYZE;