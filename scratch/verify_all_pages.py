import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'daniyou.settings')
django.setup()

from django.test import Client
from django.contrib.auth.models import User
from store.models import Order, Product, Article

c = Client(SERVER_NAME='127.0.0.1')

urls_to_test = [
    ('/', 200),
    ('/catalog/', 200),
    ('/about/', 200),
    ('/artikel/', 200),
    ('/track/', 200),
    ('/cart/', 200),
    ('/login/', 200),
]

print("=== TESTING PUBLIC URLS ===")
for url, expected in urls_to_test:
    res = c.get(url)
    status = res.status_code
    print(f"GET {url:15} -> {status} {'✓' if status == expected else '✗ FAIL'}")

# Test dynamic product detail
p = Product.objects.filter(available=True).first()
if p:
    p_url = f"/product/{p.id_slug}/"
    res = c.get(p_url)
    print(f"GET {p_url:15} -> {res.status_code} {'✓' if res.status_code == 200 else '✗ FAIL'}")

# Test article detail
art = Article.objects.filter(status='published').first()
if art:
    art_url = f"/artikel/{art.slug}/"
    res = c.get(art_url)
    print(f"GET {art_url:15} -> {res.status_code} {'✓' if res.status_code == 200 else '✗ FAIL'}")

# Test order detail
ord = Order.objects.first()
if ord:
    ord_url = f"/order/{ord.order_code}/"
    res = c.get(ord_url)
    print(f"GET {ord_url:15} -> {res.status_code} {'✓' if res.status_code == 200 else '✗ FAIL'}")

# Test logged in as Sifa (admin)
admin_user = User.objects.filter(username='Sifa').first() or User.objects.filter(is_staff=True).first()
if admin_user:
    c.force_login(admin_user)
    print(f"\n=== TESTING AUTHENTICATED AS {admin_user.username} ===")
    
    # Akun view
    res = c.get('/akun/')
    print(f"GET /akun/          -> {res.status_code} {'✓' if res.status_code == 200 else '✗ FAIL'}")
    
    # Checkout view
    res = c.get('/checkout/')
    # Empty cart redirects to /cart/, which is expected 302
    print(f"GET /checkout/      -> {res.status_code} (Redirect to cart if empty: {'✓' if res.status_code in [200, 302] else '✗ FAIL'})")

    # Admin dashboard
    res = c.get('/admin-dashboard/')
    print(f"GET /admin-dashboard/ -> {res.status_code} {'✓' if res.status_code == 200 else '✗ FAIL'}")

# Test Cart APIs
print("\n=== TESTING CART APIS ===")
cart_data = c.get('/cart/data/')
print(f"GET /cart/data/     -> {cart_data.status_code} {cart_data.json()}")

if p:
    add_res = c.post('/cart/add/', data='{"product_id": "' + str(p.id) + '", "qty": 1, "options": {"nama": "Aesthetic Board"}}', content_type='application/json')
    print(f"POST /cart/add/     -> {add_res.status_code} {add_res.json()}")

cart_data2 = c.get('/cart/data/')
print(f"GET /cart/data/ (after add) -> {cart_data2.json().get('count')} items, total {cart_data2.json().get('total_fmt')}")

# Test Track JSON API
if ord:
    track_res = c.get(f'/track/?code={ord.order_code}&json=1')
    print(f"GET /track/?json=1  -> {track_res.status_code} Order: {track_res.json().get('order', {}).get('code')}")

print("\nALL VERIFICATIONS COMPLETE!")
