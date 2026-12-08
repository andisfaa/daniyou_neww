def generate_favicon_ico_from_field(image_field):
    """Generate multi-resolution square favicon.ico (16, 32, 48, 64) from any uploaded image."""
    import os
    from PIL import Image
    try:
        if hasattr(image_field, 'path') and os.path.exists(image_field.path):
            im = Image.open(image_field.path)
            if im.mode != 'RGBA':
                im = im.convert('RGBA')
            max_dim = max(im.size)
            square_im = Image.new('RGBA', (max_dim, max_dim), (255, 255, 255, 0))
            offset = ((max_dim - im.size[0]) // 2, (max_dim - im.size[1]) // 2)
            square_im.paste(im, offset)

            out_dir = os.path.dirname(image_field.path)
            os.makedirs(out_dir, exist_ok=True)
            ico_dest = os.path.join(out_dir, 'favicon.ico')
            square_im.resize((64, 64), Image.Resampling.LANCZOS).save(
                ico_dest, format='ICO', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)]
            )
            return ico_dest
    except Exception as e:
        print('Error generating favicon.ico:', e)
    return None

import json
import os
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse, HttpResponseForbidden, Http404
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib import messages
from django.utils.text import slugify
from django.utils import timezone
from django.db.models import Sum, Count, Q, Max
from django.conf import settings

from .models import (
    Product, ProductImage, ProductVariant,
    Order, OrderItem, UserProfile,
    Testimonial, GalleryItem,
    Article, ArticleTag, WebSetting
)


def staff_required(view_func):
    """Decorator untuk memastikan hanya admin / staff yang bisa mengakses."""
    @login_required(login_url='login')
    def _wrapped(request, *args, **kwargs):
        if not request.user.is_staff:
            messages.error(request, "Akses ditolak. Halaman ini hanya untuk Administrator.")
            return redirect('home')
        return view_func(request, *args, **kwargs)
    return _wrapped


@staff_required
def admin_dashboard(request):
    """Dashboard Admin utama berbasis tema website DaniyouStuff.co."""
    tab = request.GET.get('tab', 'ringkasan').lower()
    q = request.GET.get('q', '').strip()
    status_filter = request.GET.get('status', '').strip()

    # ── METRIK / KPI RINGKASAN ────────────────────────────────
    total_orders = Order.objects.count()
    pending_orders = Order.objects.filter(status='pending').count()
    step1_count = pending_orders
    step2_count = Order.objects.filter(status__in=['confirmed', 'processing']).count()
    step3_count = Order.objects.filter(status__in=['ready', 'delivered']).count()
    step4_count = Order.objects.filter(status='completed').count()
    pending_attention_count = step1_count + step2_count
    max_status_count = max(1, step1_count, step2_count, step3_count, step4_count)
    step1_pct = round(step1_count / max_status_count * 100)
    step2_pct = round(step2_count / max_status_count * 100)
    step3_pct = round(step3_count / max_status_count * 100)
    step4_pct = round(step4_count / max_status_count * 100)
    top_sales_orders = Order.objects.all().order_by('-subtotal')[:5]

    confirmed_orders = Order.objects.filter(status__in=['confirmed', 'processing', 'ready', 'delivered']).count()
    completed_orders = step4_count
    total_revenue = Order.objects.filter(status__in=['confirmed', 'processing', 'ready', 'delivered', 'completed']).aggregate(
        total=Sum('subtotal')
    )['total'] or 0

    total_products = Product.objects.count()
    active_products = Product.objects.filter(available=True, stock__gt=0).count()
    total_articles = Article.objects.count()
    published_articles = Article.objects.filter(status='published').count()
    total_testimonials = Testimonial.objects.count()
    total_gallery = GalleryItem.objects.count()
    total_users = User.objects.count()
    total_web_settings = WebSetting.objects.count()
    active_web_setting = WebSetting.get_active()

    # ── SEMUA KOLEKSI DATA UNTUK ADMIN STUDIO TABS & CRUD ────────────────────────
    orders_qs = Order.objects.all().prefetch_related('items', 'user').order_by('-created_at')
    if status_filter and tab == 'pesanan':
        orders_qs = orders_qs.filter(status=status_filter)
    if q and tab in ['pesanan', 'ringkasan']:
        orders_qs = orders_qs.filter(
            Q(order_code__icontains=q) |
            Q(customer_name__icontains=q) |
            Q(customer_phone__icontains=q)
        )

    products_qs = Product.objects.all().prefetch_related('images', 'variants').order_by('-id')
    if q and tab == 'produk':
        products_qs = products_qs.filter(
            Q(name__icontains=q) |
            Q(category__icontains=q) |
            Q(id_slug__icontains=q)
        )

    articles_qs = Article.objects.all().prefetch_related('tags', 'author').order_by('-created_at')
    if status_filter and tab == 'artikel':
        articles_qs = articles_qs.filter(status=status_filter)
    if q and tab == 'artikel':
        articles_qs = articles_qs.filter(
            Q(title__icontains=q) |
            Q(summary__icontains=q) |
            Q(tags__name__icontains=q)
        ).distinct()

    testimonials_qs = Testimonial.objects.all().order_by('order', '-created_at')
    if q and tab == 'testimoni':
        testimonials_qs = testimonials_qs.filter(
            Q(name__icontains=q) | Q(event__icontains=q) | Q(text__icontains=q)
        )

    gallery_qs = GalleryItem.objects.all().order_by('order', '-created_at')
    if status_filter and tab == 'galeri':
        gallery_qs = gallery_qs.filter(category=status_filter)
    if q and tab == 'galeri':
        gallery_qs = gallery_qs.filter(Q(title__icontains=q) | Q(category__icontains=q))

    users_qs = User.objects.all().select_related('profile').order_by('-date_joined')
    if q and tab == 'pengguna':
        users_qs = users_qs.filter(
            Q(username__icontains=q) |
            Q(email__icontains=q) |
            Q(first_name__icontains=q) |
            Q(profile__phone_number__icontains=q)
        )

    context = {
        'active_tab': tab,
        'q': q,
        'status_filter': status_filter,
        # KPI Stats
        'total_orders': total_orders,
        'pending_orders': pending_orders,
        'confirmed_orders': confirmed_orders,
        'completed_orders': completed_orders,
        'pending_attention_count': pending_attention_count,
        'in_delivery_orders': step3_count,
        'step1_count': step1_count,
        'step2_count': step2_count,
        'step3_count': step3_count,
        'step4_count': step4_count,
        'step1_pct': step1_pct,
        'step2_pct': step2_pct,
        'step3_pct': step3_pct,
        'step4_pct': step4_pct,
        'top_sales_orders': top_sales_orders,
        'total_revenue': total_revenue,
        'total_products': total_products,
        'active_products': active_products,
        'total_articles': total_articles,
        'published_articles': published_articles,
        'total_testimonials': total_testimonials,
        'total_gallery': total_gallery,
        'total_users': total_users,
        'total_web_settings': total_web_settings,
        'active_web_setting': active_web_setting,
        'web_settings_list': WebSetting.objects.all().order_by('-is_active', '-updated_at'),
        'recent_orders': Order.objects.all().prefetch_related('items', 'user').order_by('-created_at')[:8],
        'recent_articles': Article.objects.all().order_by('-created_at')[:5],
        # Full collections for live tab switching without reloading
        'orders': orders_qs,
        'status_choices': Order.STATUS_CHOICES,
        'products': products_qs,
        'shape_choices': Product.SHAPE_CHOICES,
        'articles': articles_qs,
        'all_tags': ArticleTag.objects.all().order_by('name'),
        'article_status_choices': Article.STATUS_CHOICES,
        'testimonials': testimonials_qs,
        'gallery_items': gallery_qs,
        'gallery_categories': GalleryItem.CATEGORY_CHOICES,
        'users_list': users_qs,
    }

    return render(request, 'admin_dashboard.html', context)


# ─────────────────────────────────────────────────────────────
#  AKSI PESANAN
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_order_update_status(request, order_id):
    """Update status pesanan dan catatan admin, sambil sinkronkan stok."""
    if request.method == 'POST':
        order = get_object_or_404(Order, id=order_id)
        new_status = request.POST.get('status', '').strip()
        admin_notes = request.POST.get('admin_notes', '').strip()

        old_status = order.status
        if new_status in dict(Order.STATUS_CHOICES):
            order.status = new_status
        if admin_notes:
            order.admin_notes = admin_notes
        order.save()

        if new_status == 'cancelled' and old_status != 'cancelled':
            order.restore_stock()
        elif new_status in dict(Order.STATUS_CHOICES) and new_status != 'cancelled' and not order.stock_deducted:
            order.deduct_stock()

        messages.success(request, f"Status pesanan {order.order_code} berhasil diubah menjadi: {order.get_status_display()}.")
    return redirect(f"/admin-dashboard/?tab=pesanan")


# ─────────────────────────────────────────────────────────────
#  AKSI ARTIKEL
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_article_save(request):
    """Tambah atau edit artikel dari website."""
    if request.method == 'POST':
        article_id = request.POST.get('article_id', '').strip()
        title = request.POST.get('title', '').strip()
        slug = request.POST.get('slug', '').strip()
        summary = request.POST.get('summary', '').strip()
        content = request.POST.get('content', '').strip()
        status = request.POST.get('status', 'draft').strip()
        published_at_str = request.POST.get('published_at', '').strip()
        tags_input = request.POST.get('tags_input', '').strip()

        if not title:
            messages.error(request, "Judul artikel wajib diisi.")
            return redirect('/admin-dashboard/?tab=artikel')

        # Generate slug jika kosong
        if not slug:
            slug = slugify(title)

        # Pastikan slug unik jika baru
        if article_id:
            article = get_object_or_404(Article, id=article_id)
            if Article.objects.filter(slug=slug).exclude(id=article.id).exists():
                slug = f"{slug}-{article.id}"
        else:
            base_slug = slug
            counter = 1
            while Article.objects.filter(slug=slug).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            article = Article(author=request.user)

        article.title = title
        article.slug = slug
        article.summary = summary
        article.content = content
        article.status = status

        if published_at_str:
            try:
                dt = timezone.datetime.fromisoformat(published_at_str)
                if timezone.is_naive(dt):
                    dt = timezone.make_aware(dt)
                article.published_at = dt
            except Exception:
                pass
        elif status == 'published' and not article.published_at:
            article.published_at = timezone.now()

        # Handle Thumbnail file upload
        thumbnail_file = request.FILES.get('thumbnail')
        if thumbnail_file:
            # Validasi ukuran file (maks 5MB) dan tipe file
            allowed_types = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
            if thumbnail_file.content_type not in allowed_types:
                messages.error(request, f"Format gambar tidak didukung: {thumbnail_file.content_type}. Gunakan JPG, PNG, atau WebP.")
                return redirect('/admin-dashboard/?tab=artikel')
            if thumbnail_file.size > 5 * 1024 * 1024:
                messages.error(request, "Ukuran gambar terlalu besar (maks 5MB). Kompres gambar terlebih dahulu.")
                return redirect('/admin-dashboard/?tab=artikel')
            article.thumbnail = thumbnail_file

        try:
            article.save()
        except Exception as e:
            print(f'[ERROR] Gagal menyimpan artikel: {e}')
            messages.error(request, f"Gagal menyimpan artikel: {str(e)}")
            return redirect('/admin-dashboard/?tab=artikel')

        # Handle Tags
        if tags_input:
            tag_names = [t.strip() for t in tags_input.split(',') if t.strip()]
            tag_objs = []
            for name in tag_names:
                t_slug = slugify(name)
                tag_obj, _ = ArticleTag.objects.get_or_create(slug=t_slug, defaults={'name': name})
                tag_objs.append(tag_obj)
            article.tags.set(tag_objs)
        elif article_id:
            article.tags.clear()
        else:
            selected_tag_ids = request.POST.getlist('tags')
            if selected_tag_ids:
                article.tags.set(selected_tag_ids)

        action_word = "diperbarui" if article_id else "diterbitkan / disimpan"
        messages.success(request, f"Artikel '{article.title}' berhasil {action_word}!")

    return redirect('/admin-dashboard/?tab=artikel')


@staff_required
def admin_article_delete(request, article_id):
    """Hapus artikel."""
    if request.method == 'POST':
        article = get_object_or_404(Article, id=article_id)
        title = article.title
        article.delete()
        messages.success(request, f"Artikel '{title}' berhasil dihapus.")
    return redirect('/admin-dashboard/?tab=artikel')


# ─────────────────────────────────────────────────────────────
#  AKSI PRODUK (TAMBAH, EDIT, TOGGLE, HAPUS)
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_product_save(request):
    """Tambah atau edit produk lengkap: gambar & galeri, harga, jenis papan, varian, stok, status, dan mode edit tulisan."""
    if request.method == 'POST':
        product_id = request.POST.get('product_id', '').strip()
        name = request.POST.get('name', '').strip()
        category = request.POST.get('category', '').strip()
        size = request.POST.get('size', '').strip()
        price = request.POST.get('price', '0').strip()
        shape = request.POST.get('shape', 'round').strip()
        stock = request.POST.get('stock', '0').strip()
        description = request.POST.get('description', '').strip()
        gradient = request.POST.get('gradient', 'linear-gradient(135deg, #FFB6C1 0%, #FF69B4 100%)').strip()

        if not name:
            messages.error(request, "Nama produk wajib diisi.")
            return redirect('/admin-dashboard/?tab=produk')

        try:
            price_val = max(0, int(price))
        except ValueError:
            price_val = 50000
        try:
            stock_val = max(0, int(stock))
        except ValueError:
            stock_val = 0

        if product_id:
            product = get_object_or_404(Product, id=product_id)
            is_new = False
        else:
            id_slug = slugify(name) or 'produk'
            base_slug = id_slug
            c = 1
            while Product.objects.filter(id_slug=id_slug).exists():
                id_slug = f"{base_slug}-{c}"
                c += 1
            product = Product(id_slug=id_slug, available=True)
            is_new = True

        product.name = name
        product.category = category or 'Papan Akrilik'
        product.size = size or 'Diameter 40cm'
        product.price = price_val
        product.shape = shape or 'round'
        product.stock = stock_val
        product.description = description
        product.gradient = gradient

        # Status Aktif / Nonaktif (otomatis nonaktif jika stok <= 0 tanpa dihapus)
        if 'status_section_present' in request.POST:
            requested_available = ('available' in request.POST)
        else:
            requested_available = True if is_new else product.available
        product.available = bool(requested_available and stock_val > 0)

        # Mode Edit / Live Preview Tulisan di Gambar Papan
        if 'text_mode_section_present' in request.POST:
            product.allow_text_preview = ('allow_text_preview' in request.POST)

        # Daftar Jenis Papan Apa Saja (checkboxes + custom comma-separated)
        if 'board_types_section_present' in request.POST:
            selected_types = [t.strip() for t in request.POST.getlist('board_types') if t.strip()]
            custom_raw = request.POST.get('custom_board_types', '')
            if custom_raw:
                for item in custom_raw.split(','):
                    clean_item = item.strip()
                    if clean_item and clean_item not in selected_types:
                        selected_types.append(clean_item)
            # Deduplicate preserving order
            dedup_types = []
            for t in selected_types:
                if t not in dedup_types:
                    dedup_types.append(t)
            if not dedup_types:
                dedup_types = [dict(Product.SHAPE_CHOICES).get(product.shape, 'Bulat')]
            product.board_types = dedup_types

        # Fitur Sewa ("Termasuk dalam Sewa")
        if 'features_text' in request.POST:
            feat_lines = [ln.strip() for ln in request.POST.get('features_text', '').splitlines() if ln.strip()]
            product.features = feat_lines

        # Foto Utama
        if request.POST.get('remove_main_image') == '1':
            product.image = None
        if 'image' in request.FILES:
            product.image = request.FILES['image']

        product.save()

        # Hapus foto galeri yang dipilih untuk dihapus
        delete_img_ids = [int(i) for i in request.POST.getlist('delete_image_ids') if str(i).isdigit()]
        if delete_img_ids:
            ProductImage.objects.filter(product=product, id__in=delete_img_ids).delete()

        # Upload multiple foto galeri tambahan
        gallery_files = request.FILES.getlist('gallery_images')
        if gallery_files:
            max_order = product.images.aggregate(m=Max('order'))['m']
            next_order = (max_order + 1) if max_order is not None else 0
            for idx, f in enumerate(gallery_files):
                ProductImage.objects.create(
                    product=product,
                    image=f,
                    order=next_order + idx
                )

        # Kelola Varian Produk (Warna, Layout, Model, Tambahan Harga)
        if 'variant_section_present' in request.POST:
            v_keys = request.POST.getlist('variant_key')
            v_vals = request.POST.getlist('variant_value')
            v_prices = request.POST.getlist('variant_extra_price')
            product.variants.all().delete()
            new_variants = []
            for i in range(max(len(v_keys), len(v_vals))):
                vk = (v_keys[i] if i < len(v_keys) else '').strip()
                vv = (v_vals[i] if i < len(v_vals) else '').strip()
                vp_raw = (v_prices[i] if i < len(v_prices) else '0').strip()
                if vk and vv:
                    try:
                        vp = int(vp_raw) if vp_raw else 0
                    except ValueError:
                        vp = 0
                    new_variants.append(ProductVariant(product=product, key=vk, value=vv, extra_price=vp))
            if new_variants:
                ProductVariant.objects.bulk_create(new_variants)

        action_word = "ditambahkan" if is_new else "diperbarui"
        extra_note = " (Stok 0: produk otomatis dinonaktifkan, tidak terhapus)." if product.stock <= 0 else ""
        messages.success(request, f"Produk '{product.name}' berhasil {action_word}!{extra_note}")

    return redirect('/admin-dashboard/?tab=produk')


@staff_required
def admin_product_toggle(request, product_id):
    """Toggle status aktif/nonaktif produk."""
    if request.method == 'POST':
        product = get_object_or_404(Product, id=product_id)
        if not product.available and (product.stock or 0) <= 0:
            messages.error(request, f"Produk '{product.name}' tidak dapat diaktifkan karena stoknya masih 0. Tambahkan stok terlebih dahulu di Edit.")
        else:
            product.available = not product.available
            product.save()
            status_txt = "Aktif" if product.available else "Nonaktif"
            messages.success(request, f"Status produk '{product.name}' diubah menjadi: {status_txt}.")
    return redirect('/admin-dashboard/?tab=produk')


@staff_required
def admin_product_toggle_text_mode(request, product_id):
    """Toggle mode edit / live preview tulisan pada foto produk."""
    if request.method == 'POST':
        product = get_object_or_404(Product, id=product_id)
        product.allow_text_preview = not product.allow_text_preview
        product.save()
        mode_txt = "Aktif (Live Preview Tulisan)" if product.allow_text_preview else "Nonaktif (Pembeli Isi Form Saja)"
        messages.success(request, f"Mode edit tulisan untuk '{product.name}' diubah menjadi: {mode_txt}.")
    return redirect('/admin-dashboard/?tab=produk')


@staff_required
def admin_product_delete(request, product_id):
    """Hapus produk."""
    if request.method == 'POST':
        product = get_object_or_404(Product, id=product_id)
        name = product.name
        product.delete()
        messages.success(request, f"Produk '{name}' berhasil dihapus.")
    return redirect('/admin-dashboard/?tab=produk')


# ─────────────────────────────────────────────────────────────
#  AKSI TESTIMONI (TAMBAH, EDIT, TOGGLE STATUS, HAPUS)
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_testimonial_save(request):
    """Tambah atau edit testimoni pelanggan."""
    if request.method == 'POST':
        item_id = request.POST.get('item_id', '').strip()
        name = request.POST.get('name', '').strip()
        event = request.POST.get('event', '').strip()
        text = request.POST.get('text', '').strip()
        rating = int(request.POST.get('rating', '5'))
        avatar_color = request.POST.get('avatar_color', '#715330').strip()
        is_active = ('is_active' in request.POST)
        order = int(request.POST.get('order', '0'))

        if item_id:
            item = get_object_or_404(Testimonial, id=item_id)
            is_new = False
        else:
            item = Testimonial()
            is_new = True

        item.name = name
        item.event = event
        item.text = text
        item.rating = rating
        item.avatar_color = avatar_color
        item.is_active = is_active
        item.order = order
        item.save()

        action_word = "ditambahkan" if is_new else "diperbarui"
        messages.success(request, f"Testimoni dari '{item.name}' berhasil {action_word}!")
    return redirect('/admin-dashboard/?tab=testimoni')


@staff_required
def admin_testimonial_toggle(request, item_id):
    """Toggle status tampilkan/sembunyikan testimoni."""
    if request.method == 'POST':
        item = get_object_or_404(Testimonial, id=item_id)
        item.is_active = not item.is_active
        item.save()
        status_txt = "Ditampilkan di website" if item.is_active else "Disembunyikan dari website"
        messages.success(request, f"Status testimoni '{item.name}' diubah: {status_txt}.")
    return redirect('/admin-dashboard/?tab=testimoni')


@staff_required
def admin_testimonial_delete(request, item_id):
    """Hapus testimoni."""
    if request.method == 'POST':
        item = get_object_or_404(Testimonial, id=item_id)
        name = item.name
        item.delete()
        messages.success(request, f"Testimoni '{name}' berhasil dihapus.")
    return redirect('/admin-dashboard/?tab=testimoni')


# ─────────────────────────────────────────────────────────────
#  AKSI GALERI FOTO (TAMBAH, EDIT, TOGGLE STATUS, HAPUS)
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_gallery_save(request):
    """Upload foto baru atau edit foto galeri (ImageField)."""
    if request.method == 'POST':
        item_id = request.POST.get('item_id', '').strip()
        title = request.POST.get('title', 'Papan Akrilik').strip()
        category = request.POST.get('category', 'Papan Bulat').strip()
        order = int(request.POST.get('order', '0'))
        is_active = ('is_active' in request.POST)

        if item_id:
            item = get_object_or_404(GalleryItem, id=item_id)
            is_new = False
        else:
            item = GalleryItem()
            is_new = True

        item.title = title
        item.category = category
        item.order = order
        item.is_active = is_active

        if 'image' in request.FILES:
            item.image = request.FILES['image']

        item.save()
        action_word = "ditambahkan" if is_new else "diperbarui"
        messages.success(request, f"Foto galeri '{item.title}' berhasil {action_word}!")
    return redirect('/admin-dashboard/?tab=galeri')


@staff_required
def admin_gallery_toggle(request, item_id):
    """Toggle status tampil/sembunyi item galeri."""
    if request.method == 'POST':
        item = get_object_or_404(GalleryItem, id=item_id)
        item.is_active = not item.is_active
        item.save()
        status_txt = "Ditampilkan di galeri" if item.is_active else "Disembunyikan dari galeri"
        messages.success(request, f"Status foto galeri '{item.title}' diubah: {status_txt}.")
    return redirect('/admin-dashboard/?tab=galeri')


@staff_required
def admin_gallery_delete(request, item_id):
    """Hapus item foto galeri."""
    if request.method == 'POST':
        item = get_object_or_404(GalleryItem, id=item_id)
        title = item.title
        item.delete()
        messages.success(request, f"Foto galeri '{title}' berhasil dihapus.")
    return redirect('/admin-dashboard/?tab=galeri')


# ─────────────────────────────────────────────────────────────
#  AKSI PENGGUNA (TAMBAH USER/ADMIN & HAPUS PENGGUNA)
# ─────────────────────────────────────────────────────────────

def superuser_required(view_func):
    """Decorator untuk memastikan hanya Superuser yang dapat mengakses."""
    @login_required(login_url='login')
    def _wrapped(request, *args, **kwargs):
        if not request.user.is_superuser:
            messages.error(request, "Akses ditolak. Fitur ini hanya dapat diakses oleh Superuser.")
            return redirect('/admin-dashboard/?tab=pengguna')
        return view_func(request, *args, **kwargs)
    return _wrapped


@superuser_required
def admin_user_save(request):
    """Tambah pengguna atau admin baru (Khusus Superuser)."""
    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        email = request.POST.get('email', '').strip()
        full_name = request.POST.get('full_name', '').strip()
        password = request.POST.get('password', '').strip()
        phone_number = request.POST.get('phone_number', '').strip()
        role = request.POST.get('role', 'staff').strip()  # 'customer', 'staff', 'superuser'

        if not username:
            messages.error(request, "Username wajib diisi.")
            return redirect('/admin-dashboard/?tab=pengguna')

        if not password or len(password) < 6:
            messages.error(request, "Password minimal 6 karakter.")
            return redirect('/admin-dashboard/?tab=pengguna')

        if User.objects.filter(username=username).exists():
            messages.error(request, f"Username '{username}' sudah digunakan. Silakan pilih username lain.")
            return redirect('/admin-dashboard/?tab=pengguna')

        if email and User.objects.filter(email=email).exists():
            messages.error(request, f"Email '{email}' sudah terdaftar. Silakan gunakan email lain.")
            return redirect('/admin-dashboard/?tab=pengguna')

        # Buat user baru
        new_user = User(username=username, email=email)
        if full_name:
            names = full_name.split(' ', 1)
            new_user.first_name = names[0]
            if len(names) > 1:
                new_user.last_name = names[1]

        new_user.set_password(password)

        if role == 'superuser':
            new_user.is_staff = True
            new_user.is_superuser = True
            role_label = "Superadmin"
        elif role == 'staff':
            new_user.is_staff = True
            new_user.is_superuser = False
            role_label = "Admin"
        else:
            new_user.is_staff = False
            new_user.is_superuser = False
            role_label = "Pelanggan"

        new_user.save()

        # Update nomor telepon di UserProfile
        if phone_number:
            profile, _ = UserProfile.objects.get_or_create(user=new_user)
            profile.phone_number = phone_number
            profile.save()

        messages.success(request, f"Akun '{new_user.username}' berhasil dibuat dengan role: {role_label}!")

    return redirect('/admin-dashboard/?tab=pengguna')


@superuser_required
def admin_user_delete(request, user_id):
    """Hapus akun pengguna dari sistem."""
    if request.method == 'POST':
        target_user = get_object_or_404(User, id=user_id)

        # Cek jangan sampai menghapus akun sendiri
        if target_user.id == request.user.id:
            messages.error(request, "Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.")
            return redirect('/admin-dashboard/?tab=pengguna')

        # Cek jika satu-satunya superuser
        if target_user.is_superuser and User.objects.filter(is_superuser=True).count() <= 1:
            messages.error(request, "Tidak dapat menghapus satu-satunya Superadmin dalam sistem.")
            return redirect('/admin-dashboard/?tab=pengguna')

        username = target_user.username
        target_user.delete()
        messages.success(request, f"Pengguna '{username}' berhasil dihapus dari sistem.")

    return redirect('/admin-dashboard/?tab=pengguna')


# ─────────────────────────────────────────────────────────────
#  AKSI PENGATURAN WEB (CRUD SETTINGS & BRANDING)
# ─────────────────────────────────────────────────────────────

@staff_required
def admin_web_setting_save(request):
    """Simpan perubahan atau buat profil pengaturan web baru (Create & Update)."""
    if request.method == 'POST':
        setting_id = request.POST.get('setting_id', '').strip()
        is_new = not bool(setting_id)

        if setting_id:
            setting = get_object_or_404(WebSetting, id=setting_id)
        else:
            setting = WebSetting()

        # Profil & Identitas
        setting.name = request.POST.get('name', 'Pengaturan Web').strip() or 'Pengaturan Web'
        if 'is_active' in request.POST or is_new:
            setting.is_active = ('is_active' in request.POST) or (is_new and WebSetting.objects.count() == 0)

        setting.site_name = request.POST.get('site_name', 'DaniyouStuff.co').strip() or 'DaniyouStuff.co'
        setting.tagline = request.POST.get('tagline', '').strip()
        setting.meta_description = request.POST.get('meta_description', '').strip()

        # Hero Section
        setting.hero_badge = request.POST.get('hero_badge', '').strip()
        setting.hero_title = request.POST.get('hero_title', '').strip()
        setting.hero_description = request.POST.get('hero_description', '').strip()
        setting.hero_cta_text = request.POST.get('hero_cta_text', 'Lihat Katalog').strip() or 'Lihat Katalog'
        setting.hero_cta_link = request.POST.get('hero_cta_link', '/catalog/').strip() or '/catalog/'
        setting.hero_wa_text = request.POST.get('hero_wa_text', 'Chat WhatsApp').strip() or 'Chat WhatsApp'

        # Statistik Hero
        setting.stat_1_val = request.POST.get('stat_1_val', '500+').strip()
        setting.stat_1_lbl = request.POST.get('stat_1_lbl', 'Pelanggan Puas').strip()
        setting.stat_2_val = request.POST.get('stat_2_val', '1200+').strip()
        setting.stat_2_lbl = request.POST.get('stat_2_lbl', 'Foto Diabadikan').strip()
        setting.stat_3_val = request.POST.get('stat_3_val', '4.9 ⭐').strip()
        setting.stat_3_lbl = request.POST.get('stat_3_lbl', 'Rating').strip()
        setting.stat_4_val = request.POST.get('stat_4_val', '1+ Tahun').strip()
        setting.stat_4_lbl = request.POST.get('stat_4_lbl', 'Melayani').strip()

        # Kontak & Social Media
        setting.whatsapp_number = request.POST.get('whatsapp_number', '').strip() or '+62 813-5694-2724'
        setting.whatsapp_default_message = request.POST.get('whatsapp_default_message', '').strip()
        setting.instagram_username = request.POST.get('instagram_username', '').strip()
        setting.instagram_url = request.POST.get('instagram_url', '').strip()
        setting.email_contact = request.POST.get('email_contact', '').strip()
        setting.address = request.POST.get('address', '').strip()
        setting.footer_description = request.POST.get('footer_description', '').strip()

        # Banner Pengumuman
        setting.announcement_active = ('announcement_active' in request.POST)
        setting.announcement_text = request.POST.get('announcement_text', '').strip()
        setting.announcement_link = request.POST.get('announcement_link', '').strip()

        # Mode Kustomisasi Interaktif (Live Preview Mandiri vs Dikustomisasi Admin)
        setting.customization_mode_active = ('customization_mode_active' in request.POST)

        # Tema & Warna
        setting.primary_color = request.POST.get('primary_color', '#715330').strip() or '#715330'
        setting.primary_hover = request.POST.get('primary_hover', '#543c22').strip() or '#543c22'
        setting.accent_color = request.POST.get('accent_color', '#FAF7F2').strip() or '#FAF7F2'

        # Upload Media / Gambar (Favicon, Logo, Footer Logo)
        if 'favicon' in request.FILES:
            setting.favicon = request.FILES['favicon']
        elif request.POST.get('remove_favicon') == '1':
            setting.favicon = None

        if 'logo' in request.FILES:
            setting.logo = request.FILES['logo']
        elif request.POST.get('remove_logo') == '1':
            setting.logo = None

        if 'footer_logo' in request.FILES:
            setting.footer_logo = request.FILES['footer_logo']
        elif request.POST.get('remove_footer_logo') == '1':
            setting.footer_logo = None

        # Simpan seluruh extra_settings (16 grup konfigurasi Website Settings)
        extra = dict(setting.extra_settings or {})
        known_extra_keys = [
            'navHome', 'navAbout', 'navShop', 'navArticles', 'navTracking', 'navContact',
            'hours', 'whatsapp_link', 'heroHighlight', 'heroLine3', 'heroNote',
            'homeExploreEyebrow', 'homeExploreTitle', 'homeExploreDescription',
            'homeCardAboutTitle', 'homeCardAboutDesc', 'homeCardAboutCta',
            'homeCardShopTitle', 'homeCardShopDesc', 'homeCardShopCta',
            'homeCardArticlesTitle', 'homeCardArticlesDesc', 'homeCardArticlesCta',
            'homeCardTrackingTitle', 'homeCardTrackingDesc', 'homeCardTrackingCta',
            'homeCardContactTitle', 'homeCardContactDesc', 'homeCardContactCta',
            'aboutEyebrow', 'aboutTitle', 'aboutParagraph1', 'aboutParagraph2',
            'shopEyebrow', 'shopTitle', 'shopDescription', 'customEyebrow', 'customTitle', 'customDescription',
            'articlesEyebrow', 'articlesTitle', 'articlesDescription',
            'trackingEyebrow', 'trackingTitle', 'trackingDescription',
            'contactEyebrow', 'contactTitle', 'contactDescription',
            'footerSignature', 'footerConnectText', 'footerCol1Title', 'footerExploreHome',
            'footerExploreAbout', 'footerExploreShop', 'footerExploreJournal',
            'footerCol2Title', 'footerHelpTrack', 'footerHelpCustom', 'footerHelpContact',
            'footerHelpFaq', 'footerCol3Title', 'footerCopyright', 'footerBottomTagline',
            'colorInk', 'colorCream', 'colorAccent'
        ]
        for key in known_extra_keys:
            if key in request.POST:
                extra[key] = request.POST.get(key, '').strip()

        for chk in ['showHomeExplore', 'showHomeReviews', 'showHomeGallery', 'footerShowWhatsapp']:
            extra[chk] = (chk in request.POST)

        setting.extra_settings = extra

        setting.save()
        action_word = "dibuat" if is_new else "diperbarui"
        messages.success(request, f"Pengaturan web '{setting.name}' berhasil {action_word}!")

    return redirect('/admin-dashboard/?tab=pengaturan')


@staff_required
def admin_web_setting_activate(request, setting_id):
    """Aktifkan profil pengaturan web tertentu."""
    if request.method == 'POST':
        setting = get_object_or_404(WebSetting, id=setting_id)
        setting.is_active = True
        setting.save()
        messages.success(request, f"Profil pengaturan '{setting.name}' sekarang telah aktif di seluruh website!")
    return redirect('/admin-dashboard/?tab=pengaturan')


@staff_required
def admin_web_setting_delete(request, setting_id):
    """Hapus profil pengaturan web (Delete)."""
    if request.method == 'POST':
        setting = get_object_or_404(WebSetting, id=setting_id)

        if WebSetting.objects.count() <= 1:
            messages.error(request, "Tidak dapat menghapus satu-satunya profil pengaturan web. Minimal harus ada 1 profil tersisa.")
            return redirect('/admin-dashboard/?tab=pengaturan')

        was_active = setting.is_active
        name = setting.name
        setting.delete()

        # Jika yang dihapus sedang aktif, aktifkan profil pertama yang ada
        if was_active:
            fallback = WebSetting.objects.first()
            if fallback:
                fallback.is_active = True
                fallback.save()

        messages.success(request, f"Profil pengaturan '{name}' berhasil dihapus.")

    return redirect('/admin-dashboard/?tab=pengaturan')
