from django.conf import settings
from .models import Product, WebSetting, Order


def cart_globals(request):
    """Context processor: inject cart info, pengaturan web, user orders, & Midtrans key"""
    cart = request.session.get('cart', [])
    cart_count = len(cart)
    cart_total = sum(item.get('price', 0) * item.get('qty', 1) for item in cart)

    def format_price(price):
        return f"Rp{price:,.0f}".replace(',', '.')

    user_orders = []
    if request.user.is_authenticated:
        try:
            user_orders = Order.objects.filter(user=request.user).order_by('-created_at')[:10]
        except Exception:
            user_orders = []

    return {
        'cart_count': cart_count,
        'cart_total': cart_total,
        'cart_items': cart,
        'format_price': format_price,
        'products': Product.objects.filter(available=True, stock__gt=0),
        'web_settings': WebSetting.get_active(),
        'user_orders': user_orders,
        'MIDTRANS_CLIENT_KEY': getattr(settings, 'MIDTRANS_CLIENT_KEY', 'SB-Mid-client-t9_XFmV5ZHrvWcZH'),
    }

