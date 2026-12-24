from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Category, Restaurant, Product


class Command(BaseCommand):
    help = "Seeds the QuickMart database with demo restaurants and menu items"

    def handle(self, *args, **options):
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@quickmart.local", "admin123")

        categories = {}
        for name in ["Pizza", "Burgers", "Indian", "Desserts", "Drinks",
                     "Electronics", "Groceries", "Fashion", "Home & Kitchen"]:
            categories[name], _ = Category.objects.get_or_create(name=name)

        restaurants = [
            ("Tasty Bites", "Fresh flavors and family favorites.", "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4", 4.8, "20-30 min"),
            ("The Burger House", "Smoky burgers grilled to perfection.", "https://images.unsplash.com/photo-1552566626-52f8b828add9", 4.7, "25-35 min"),
            ("Spice Garden", "Authentic Indian dishes made fresh.", "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f", 4.9, "30-40 min"),
        ]
        restaurant_objects = {}
        for name, description, image, rating, delivery in restaurants:
            restaurant_objects[name], _ = Restaurant.objects.update_or_create(
                name=name,
                defaults={"description": description, "image": image, "rating": rating,
                          "delivery_time": delivery, "is_active": True},
            )

        products = [
            ("Margherita Pizza", "Classic pizza with tomato, mozzarella and basil", 349, "Pizza", "Tasty Bites", "https://images.unsplash.com/photo-1574071318508-1cdbab80d002"),
            ("Farmhouse Pizza", "Vegetables, olives and fresh herbs", 449, "Pizza", "Tasty Bites", "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38"),
            ("Smoked Chicken Burger", "Grilled chicken, cheese and house sauce", 299, "Burgers", "The Burger House", "https://images.unsplash.com/photo-1568901346375-23c9450c58cd"),
            ("Classic Veg Burger", "Crispy patty, lettuce and signature sauce", 249, "Burgers", "The Burger House", "https://images.unsplash.com/photo-1550547660-d9450f859349"),
            ("Paneer Butter Masala", "Soft paneer in a rich tomato gravy", 320, "Indian", "Spice Garden", "https://images.unsplash.com/photo-1631452180539-96aca7d48617"),
            ("Chicken Biryani", "Slow-cooked basmati rice with aromatic spices", 380, "Indian", "Spice Garden", "https://images.unsplash.com/photo-1563379926898-05f4575a45d8"),
            ("Chocolate Lava Cake", "Warm chocolate cake with a molten center", 199, "Desserts", "Tasty Bites", "https://images.unsplash.com/photo-1606313564200-e75d5e30476c"),
            ("Berry Cheesecake", "Creamy cheesecake topped with fresh berries", 220, "Desserts", "Tasty Bites", "https://images.unsplash.com/photo-1524351199678-941a58a3df50"),
            ("Fresh Lime Soda", "Chilled lemon soda with mint and ice", 89, "Drinks", "Tasty Bites", "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd"),
            ("Mango Smoothie", "Creamy mango smoothie topped with fresh mango", 149, "Drinks", "The Burger House", "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4"),
            ("Cold Coffee", "Rich cold coffee blended with milk and ice", 129, "Drinks", "Tasty Bites", "https://images.unsplash.com/photo-1461023058943-07fcbe16d735"),
            ("Virgin Mojito", "Refreshing mint and lime cooler", 119, "Drinks", "Spice Garden", "https://images.unsplash.com/photo-1556679343-c7306c1976bc"),
            ("Wireless Bluetooth Earbuds", "Compact earbuds with clear sound and charging case", 1299, "Electronics", None, "https://images.unsplash.com/photo-1590658268037-6bf12165a8df"),
            ("Smart Fitness Watch", "Track steps, workouts and daily activity", 2499, "Electronics", None, "https://images.unsplash.com/photo-1523275335684-37898b6baf30"),
            ("Premium Cotton T-Shirt", "Soft everyday casual wear in regular fit", 599, "Fashion", None, "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab"),
            ("Basmati Rice 5 kg", "Long-grain aromatic basmati rice", 699, "Groceries", None, "https://images.unsplash.com/photo-1586201375761-83865001e31c"),
            ("Cooking Essentials Combo", "Cooking oil, spices and daily kitchen essentials", 899, "Groceries", None, "https://images.unsplash.com/photo-1542838132-92c53300491e"),
            ("Stainless Steel Kettle", "Electric kettle for quick tea and coffee", 1499, "Home & Kitchen", None, "https://images.unsplash.com/photo-1594213114663-d94db9b17125"),
        ]
        for name, description, price, category, restaurant, image in products:
            Product.objects.update_or_create(
                name=name,
                defaults={"description": description, "price": price,
                          "category": categories[category],
                          "restaurant": restaurant_objects.get(restaurant),
                          "image": image, "stock": 100, "is_active": True},
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded. Admin login: admin / admin123"))