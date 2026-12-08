from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
import json


class UserProfile(models.Model):
    """Profil Tambahan Pengguna (Nomor HP & Alamat)"""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    phone_number = models.CharField(max_length=30, blank=True, null=True, verbose_name="Nomor WhatsApp / HP")
    address = models.TextField(blank=True, null=True, verbose_name="Alamat Lengkap")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'store_user_profile'
        verbose_name = 'Profil Pengguna'
        verbose_name_plural = 'Daftar Profil Pengguna'

    def __str__(self):
        return f"{self.user.username} ({self.phone_number or 'Belum ada nomor'})"


@receiver(post_save, sender=User)
def create_or_update_user_profile(sender, instance, created, **kwargs):
    if kwargs.get('raw'):
        return
    if created:
        UserProfile.objects.get_or_create(user=instance)
    else:
        if hasattr(instance, 'profile'):
            instance.profile.save()
        else:
            UserProfile.objects.get_or_create(user=instance)


class Product(models.Model):
    """Model Produk DaniyouStuff"""
    SHAPE_CHOICES = [
        ('round', 'Bulat'),
        ('dome', 'Kubah'),
        ('arch', 'Kubah (Arch)'),
        ('rect', 'Persegi'),
        ('box', 'Flowerbox'),
        ('flowerbox', 'Flowerbox'),
        ('large', 'Besar / Persegi'),
    ]
    DEFAULT_BOARD_TYPES = ['Bulat', 'Kubah', 'Persegi', 'Flowerbox']

    id_slug = models.SlugField(unique=True, max_length=50)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100)
    size = models.CharField(max_length=50)
    price = models.IntegerField()
    shape = models.CharField(max_length=50, choices=SHAPE_CHOICES)
    description = models.TextField()
    features = models.JSONField(default=list)
    board_types = models.JSONField(default=list, blank=True, verbose_name="Daftar Jenis Papan Tersedia")
    allow_text_preview = models.BooleanField(default=True, verbose_name="Mode Edit / Preview Tulisan di Gambar")
    gradient = models.CharField(max_length=200)
    image = models.ImageField(upload_to='products/', blank=True, null=True, verbose_name="Foto Utama Produk")
    available = models.BooleanField(default=True)
    stock = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'store_product'
        ordering = ['id']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.stock is None or self.stock <= 0:
            self.stock = 0
            self.available = False
        super().save(*args, **kwargs)

    def get_board_types(self):
        if self.board_types and isinstance(self.board_types, list) and len(self.board_types) > 0:
            return self.board_types
        return list(self.DEFAULT_BOARD_TYPES)

    def get_image_url(self):
        """Return URL gambar utama - handle full Cloudinary URL atau path relatif."""
        if not self.image:
            return ''
        val = str(self.image)
        if val.startswith(('http://', 'https://')):
            return val
        try:
            return self.image.url
        except Exception:
            return val

    def get_images(self):
        imgs = []
        seen = set()
        if self.image:
            u = self.get_image_url()
            if u and u not in seen:
                imgs.append(u)
                seen.add(u)
        for pi in self.images.all():
            u = pi.get_url()
            if u and u not in seen:
                imgs.append(u)
                seen.add(u)
        return imgs


class ProductImage(models.Model):
    """Gambar Produk"""
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='products/', blank=True, null=True, verbose_name="Foto Produk")
    path = models.CharField(max_length=300, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        db_table = 'store_product_image'
        ordering = ['order']

    def __str__(self):
        return f"{self.product.name} - img {self.order}"

    def get_url(self):
        if self.image:
            val = str(self.image)
            if val.startswith(('http://', 'https://')):
                return val
            try:
                return self.image.url
            except Exception:
                return val
        return self.path or ''


class ProductVariant(models.Model):
    """Varian Produk (warna, layout, model, dll)"""
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    key = models.CharField(max_length=50)   # contoh: 'boardColor', 'warna', 'model'
    label = models.CharField(max_length=100, blank=True)  # contoh: 'Warna Papan'
    value = models.CharField(max_length=100)  # contoh: 'Pink Soft'
    extra_price = models.IntegerField(default=0)  # harga tambahan (mis: Landscape +15000)

    class Meta:
        db_table = 'store_product_variant'

    def __str__(self):
        return f"{self.product.name} | {self.key}: {self.value}"


class Order(models.Model):
    """Pesanan / Order Pelanggan"""
    STATUS_CHOICES = [
        ('pending', 'Menunggu Verifikasi Pembayaran'),
        ('confirmed', 'Pembayaran Dikonfirmasi'),
        ('processing', 'Sedang Diproses'),
        ('ready', 'Siap Dikirim / Diambil'),
        ('delivered', 'Sedang Dikirim'),
        ('completed', 'Pesanan Selesai'),
        ('cancelled', 'Dibatalkan'),
    ]

    PAYMENT_CHOICES = [
        ('midtrans', 'QRIS & Pembayaran Digital Otomatis'),
        ('qris', 'QRIS Manual'),
        ('transfer', 'Transfer Bank Manual'),
        ('whatsapp', 'Pesan via WhatsApp'),
    ]

    DELIVERY_CHOICES = [
        ('courier', 'Diantar via Kurir (Antar-Jemput)'),
        ('pickup', 'Ambil Sendiri di Studio / Lokasi'),
    ]

    order_code = models.CharField(max_length=30, unique=True, verbose_name="Kode Pesanan")
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders', verbose_name="Akun Pelanggan")
    customer_name = models.CharField(max_length=100, verbose_name="Nama Pemesan")
    customer_phone = models.CharField(max_length=30, verbose_name="No. WhatsApp / HP")
    delivery_method = models.CharField(max_length=20, choices=DELIVERY_CHOICES, default='courier', verbose_name="Metode Pengambilan")
    shipping_fee = models.IntegerField(default=15000, verbose_name="Biaya Kurir / Ongkir (Rp)")
    customer_address = models.TextField(blank=True, verbose_name="Alamat Pengiriman")
    event_date = models.DateField(null=True, blank=True, verbose_name="Tanggal Acara")
    notes = models.TextField(blank=True, verbose_name="Catatan Khusus / Kustomisasi")
    subtotal = models.IntegerField(default=0, verbose_name="Total Bayar (Rp)")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending', verbose_name="Status Pesanan")
    payment_method = models.CharField(max_length=20, choices=PAYMENT_CHOICES, default='qris', verbose_name="Metode Pembayaran")
    payment_proof = models.FileField(upload_to='payment_proofs/', blank=True, null=True, verbose_name="Bukti Pembayaran QRIS")
    snap_token = models.CharField(max_length=255, blank=True, null=True, verbose_name="Midtrans Snap Token")
    midtrans_transaction_id = models.CharField(max_length=100, blank=True, null=True, verbose_name="ID Transaksi Midtrans")
    payment_type = models.CharField(max_length=50, blank=True, null=True, verbose_name="Tipe Pembayaran Midtrans")
    admin_notes = models.TextField(blank=True, verbose_name="Catatan Admin")
    wa_message = models.TextField(blank=True, verbose_name="Draft Pesan WhatsApp")
    stock_deducted = models.BooleanField(default=False, verbose_name="Stok Sudah Dikurangi")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Waktu Pemesanan")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Terakhir Diperbarui")

    class Meta:
        db_table = 'store_order'
        ordering = ['-created_at']
        verbose_name = 'Pesanan'
        verbose_name_plural = 'Daftar Pesanan'

    def __str__(self):
        return f"{self.order_code} - {self.customer_name} ({self.get_status_display()})"

    @property
    def total_amount(self):
        """Kembalikan subtotal/total pesanan untuk format tampilan mata uang."""
        return self.subtotal or 0

    def deduct_stock(self):
        """Kurangi stok produk sesuai OrderItem secara atomik (hanya sekali per order)."""
        from django.db import transaction
        with transaction.atomic():
            locked_order = Order.objects.select_for_update().get(pk=self.pk)
            if locked_order.stock_deducted:
                return False
            for item in locked_order.items.select_related('product').all():
                prod = item.product
                if not prod and item.product_name:
                    prod = Product.objects.filter(name=item.product_name).first()
                if prod:
                    locked_prod = Product.objects.select_for_update().get(pk=prod.pk)
                    qty = max(1, int(item.qty or 1))
                    locked_prod.stock = max(0, (locked_prod.stock or 0) - qty)
                    if locked_prod.stock <= 0:
                        locked_prod.stock = 0
                        locked_prod.available = False
                    locked_prod.save()
            locked_order.stock_deducted = True
            locked_order.save(update_fields=['stock_deducted'])
            self.stock_deducted = True
        return True

    def restore_stock(self):
        """Kembalikan stok produk jika pesanan dibatalkan/gagal/kadaluarsa."""
        from django.db import transaction
        with transaction.atomic():
            locked_order = Order.objects.select_for_update().get(pk=self.pk)
            if not locked_order.stock_deducted:
                return False
            for item in locked_order.items.select_related('product').all():
                prod = item.product
                if not prod and item.product_name:
                    prod = Product.objects.filter(name=item.product_name).first()
                if prod:
                    locked_prod = Product.objects.select_for_update().get(pk=prod.pk)
                    qty = max(1, int(item.qty or 1))
                    was_zero = (locked_prod.stock or 0) <= 0
                    locked_prod.stock = (locked_prod.stock or 0) + qty
                    if was_zero and locked_prod.stock > 0:
                        locked_prod.available = True
                    locked_prod.save()
            locked_order.stock_deducted = False
            locked_order.save(update_fields=['stock_deducted'])
            self.stock_deducted = False
        return True


class OrderItem(models.Model):
    """Item dalam Pesanan"""
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    product_name = models.CharField(max_length=100)
    price = models.IntegerField()
    qty = models.IntegerField(default=1)
    options = models.JSONField(default=dict)
    image = models.CharField(max_length=300, blank=True)

    class Meta:
        db_table = 'store_order_item'

    def __str__(self):
        return f"{self.product_name} x{self.qty}"

    def total(self):
        return self.price * self.qty


class Testimonial(models.Model):
    """Testimoni / Cerita Pelanggan untuk Halaman About & Beranda"""
    name = models.CharField(max_length=100, verbose_name="Nama Pelanggan")
    event = models.CharField(max_length=150, verbose_name="Momen / Acara", help_text="Contoh: Wisuda S1 UNHAS 2024 / Semhas UMI 2024")
    text = models.TextField(verbose_name="Isi Testimoni / Ulasan")
    rating = models.IntegerField(default=5, verbose_name="Rating Bintang (1-5)")
    avatar_color = models.CharField(max_length=30, default="#715330", verbose_name="Warna Avatar (HEX)", help_text="Contoh: #FFB6C1, #1565C0, #E91E8C, #0D47A1")
    order = models.IntegerField(default=0, verbose_name="Urutan Tampil")
    is_active = models.BooleanField(default=True, verbose_name="Tampilkan di Web")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Waktu Ditambahkan")

    class Meta:
        db_table = 'store_testimonial'
        ordering = ['order', '-created_at']
        verbose_name = 'Testimoni Pelanggan'
        verbose_name_plural = 'Daftar Testimoni Pelanggan'

    def __str__(self):
        return f"{self.name} ({self.event})"

    @property
    def color(self):
        return self.avatar_color or '#715330'

    @property
    def initial(self):
        return self.name[0].upper() if self.name else 'D'


class GalleryItem(models.Model):
    """Foto Galeri / Portfolio untuk Halaman About"""
    CATEGORY_CHOICES = [
        ('Papan Bulat', 'Papan Bulat'),
        ('Papan Kubah', 'Papan Kubah'),
        ('Flowerbox', 'Flowerbox'),
        ('Papan Besar', 'Papan Besar'),
    ]

    title = models.CharField(max_length=150, blank=True, verbose_name="Judul / Keterangan Foto", default="Papan Akrilik")
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Papan Bulat', verbose_name="Kategori Papan")
    image = models.ImageField(upload_to='gallery/', blank=True, null=True, verbose_name="Foto Galeri")
    static_path = models.CharField(max_length=300, blank=True, verbose_name="Path Foto (Legacy)")
    order = models.IntegerField(default=0, verbose_name="Urutan Tampil")
    is_active = models.BooleanField(default=True, verbose_name="Tampilkan di Web")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Waktu Ditambahkan")

    class Meta:
        db_table = 'store_gallery_item'
        ordering = ['order', '-created_at']
        verbose_name = 'Foto Galeri (Portfolio)'
        verbose_name_plural = 'Daftar Foto Galeri'

    def __str__(self):
        return f"{self.category} - {self.title or 'Foto'}"

    def get_src(self):
        if self.image:
            val = str(self.image)
            if val.startswith(('http://', 'https://')):
                return val
            try:
                return self.image.url
            except Exception:
                return val
        if self.static_path:
            return self.static_path
        return ''


# ─────────────────────────────────────────────────────────────
#  ARTIKEL / BLOG
# ─────────────────────────────────────────────────────────────

class ArticleTag(models.Model):
    """Tag / Label untuk Artikel"""
    name = models.CharField(max_length=50, unique=True, verbose_name="Nama Tag")
    slug = models.SlugField(max_length=60, unique=True, verbose_name="Slug Tag")

    class Meta:
        db_table = 'store_article_tag'
        verbose_name = 'Tag Artikel'
        verbose_name_plural = 'Daftar Tag Artikel'

    def __str__(self):
        return self.name


class Article(models.Model):
    """Model Artikel / Blog DaniyouStuff.co"""
    STATUS_CHOICES = [
        ('draft', 'Draft (Belum Terbit)'),
        ('published', 'Dipublikasikan'),
        ('archived', 'Diarsipkan'),
    ]

    title = models.CharField(max_length=200, verbose_name="Judul Artikel")
    slug = models.SlugField(
        max_length=220, unique=True, verbose_name="Slug URL",
        help_text="Otomatis tersinkronisasi dari judul. Gunakan huruf kecil dan tanda hubung."
    )
    thumbnail = models.FileField(
        upload_to='articles/thumbnails/', blank=True, null=True,
        verbose_name="Thumbnail / Gambar Utama"
    )
    summary = models.TextField(
        max_length=500, verbose_name="Ringkasan Artikel",
        help_text="Ringkasan singkat yang muncul di daftar artikel (maks. 500 karakter)."
    )
    content = models.TextField(verbose_name="Isi Artikel Lengkap")
    tags = models.ManyToManyField(
        ArticleTag, blank=True, verbose_name="Tags Artikel",
        related_name='articles'
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='draft',
        verbose_name="Status Publikasi"
    )
    published_at = models.DateTimeField(
        null=True, blank=True, verbose_name="Jadwal / Waktu Terbit",
        help_text="Kosongkan untuk menyimpan sebagai draft. Isi jadwal untuk terbit otomatis."
    )
    author = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        verbose_name="Penulis"
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Dibuat")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Diperbarui")

    class Meta:
        db_table = 'store_article'
        ordering = ['-published_at', '-created_at']
        verbose_name = 'Artikel'
        verbose_name_plural = 'Daftar Artikel'

    def __str__(self):
        return f"{self.title} [{self.get_status_display()}]"

    def is_live(self):
        """Cek apakah artikel sudah tayang (published + waktu terbit sudah lewat)."""
        from django.utils import timezone
        return (
            self.status == 'published'
            and (self.published_at is None or self.published_at <= timezone.now())
        )

    def get_thumbnail_url(self):
        """Return URL thumbnail artikel secara aman — handle Cloudinary, local, maupun kosong."""
        if not self.thumbnail:
            return ''
        val = str(self.thumbnail).strip()
        # Auto-perbaiki URL rusak satu slash (https:/ -> https://)
        import re
        if re.match(r'^https:/[^/]', val):
            val = 'https://' + val[7:]
        elif re.match(r'^http:/[^/]', val):
            val = 'http://' + val[6:]
        if val.startswith(('http://', 'https://')):
            return val
        try:
            return self.thumbnail.url
        except Exception:
            return val


# ─────────────────────────────────────────────────────────────
#  PENGATURAN TAMPILAN WEB (WEB SETTINGS & BRANDING)
# ─────────────────────────────────────────────────────────────

class WebSetting(models.Model):
    """Pengaturan tampilan, branding, favicon, hero, kontak, dan tema website."""
    name = models.CharField(max_length=100, default="Pengaturan Standar (Default)", verbose_name="Nama Profil Pengaturan")
    is_active = models.BooleanField(default=True, verbose_name="Aktifkan Profil Ini")

    # Identitas & Branding
    site_name = models.CharField(max_length=100, default="DaniyouStuff.co", verbose_name="Nama Brand / Website")
    tagline = models.CharField(max_length=200, default="Papan Akrilik Aesthetic di Makassar & Gowa", verbose_name="Tagline / Slogan")
    meta_description = models.TextField(
        default="Sewa papan akrilik aesthetic untuk wisuda, semhas, ulang tahun & momen spesialmu. Custom teks, warna beragam, antar-jemput.",
        verbose_name="Meta Description (SEO)",
        blank=True
    )
    favicon = models.ImageField(upload_to='web_settings/favicon/', blank=True, null=True, verbose_name="Favicon (.ico, .png, .jpg)")
    logo = models.ImageField(upload_to='web_settings/logo/', blank=True, null=True, verbose_name="Logo Utama Website")
    footer_logo = models.ImageField(upload_to='web_settings/footer_logo/', blank=True, null=True, verbose_name="Logo Footer (Opsional)")

    # Hero Section
    hero_badge = models.CharField(max_length=150, default="Papan Akrilik Aesthetic di Makassar & Gowa", verbose_name="Teks Badge Hero")
    hero_title = models.CharField(max_length=200, default="Abadikan Momenmu Dengan Papan Akrilik Aesthetic", verbose_name="Judul Utama Hero")
    hero_description = models.TextField(
        default="Sewa papan akrilik premium dengan dekorasi bunga segar untuk wisuda, semhas, ulang tahun & momen spesialmu. Custom teks gratis!",
        verbose_name="Deskripsi Hero"
    )
    hero_cta_text = models.CharField(max_length=60, default="Lihat Katalog", verbose_name="Teks Tombol Utama")
    hero_cta_link = models.CharField(max_length=100, default="/catalog/", verbose_name="Link Tombol Utama")
    hero_wa_text = models.CharField(max_length=60, default="Chat WhatsApp", verbose_name="Teks Tombol WhatsApp")

    # Statistik Hero
    stat_1_val = models.CharField(max_length=50, default="500+", verbose_name="Statistik 1 Nilai")
    stat_1_lbl = models.CharField(max_length=100, default="Pelanggan Puas", verbose_name="Statistik 1 Label")
    stat_2_val = models.CharField(max_length=50, default="1200+", verbose_name="Statistik 2 Nilai")
    stat_2_lbl = models.CharField(max_length=100, default="Foto Diabadikan", verbose_name="Statistik 2 Label")
    stat_3_val = models.CharField(max_length=50, default="4.9 ⭐", verbose_name="Statistik 3 Nilai")
    stat_3_lbl = models.CharField(max_length=100, default="Rating", verbose_name="Statistik 3 Label")
    stat_4_val = models.CharField(max_length=50, default="1+ Tahun", verbose_name="Statistik 4 Nilai")
    stat_4_lbl = models.CharField(max_length=100, default="Melayani", verbose_name="Statistik 4 Label")

    # Kontak & Media Sosial
    whatsapp_number = models.CharField(max_length=40, default="+62 813-5694-2724", verbose_name="Nomor WhatsApp")
    whatsapp_default_message = models.TextField(
        default="Halo DaniyouStuff.co, saya ingin bertanya tentang sewa papan akrilik.",
        verbose_name="Pesan Default WhatsApp"
    )
    instagram_username = models.CharField(max_length=100, default="daniyoustuff.co", verbose_name="Username Instagram")
    instagram_url = models.CharField(max_length=200, default="https://instagram.com/daniyoustuff.co", verbose_name="URL Profil Instagram")
    email_contact = models.CharField(max_length=100, default="admin@daniyoustuff.co", verbose_name="Email Kontak")
    address = models.CharField(max_length=255, default="Makassar, Sulawesi Selatan", verbose_name="Alamat / Kota Operasional")
    footer_description = models.TextField(
        default="Spesialis papan akrilik aesthetic untuk momen spesialmu. Custom, elegan, dan berkualitas.",
        verbose_name="Deskripsi Footer Singkat"
    )

    # Banner Pengumuman (Top Announcement Bar)
    announcement_active = models.BooleanField(default=False, verbose_name="Aktifkan Banner Pengumuman")
    announcement_text = models.CharField(
        max_length=255, blank=True,
        default="🎉 Promo Spesial Wisuda & Semhas! Diskon sewa 10% untuk pemesanan minggu ini.",
        verbose_name="Teks Pengumuman"
    )
    announcement_link = models.CharField(max_length=200, blank=True, default="/catalog/", verbose_name="Link Pengumuman (Opsional)")

    # Mode Kustomisasi Interaktif
    customization_mode_active = models.BooleanField(
        default=True,
        verbose_name="Mode Kustomisasi Mandiri Aktif (Live Preview)",
        help_text="Jika Dicentang (Aktif): Kostumer dapat mencoba mode kustomisasi mandiri dengan live preview teks langsung di atas papan. Jika Tidak Dicentang (Nonaktif): Pilihan di katalog & detail hanya sebagai contoh referensi, teks tetap diisi oleh pelanggan dan nantinya akan ditata/dikustomisasi secara manual oleh Admin Daniyou."
    )

    # Tema & Warna
    primary_color = models.CharField(max_length=30, default="#715330", verbose_name="Warna Utama (Primary Brown)")
    primary_hover = models.CharField(max_length=30, default="#543c22", verbose_name="Warna Utama Hover")
    accent_color = models.CharField(max_length=30, default="#FAF7F2", verbose_name="Warna Latar (Cream)")
    extra_settings = models.JSONField(default=dict, blank=True, verbose_name="Pengaturan Tambahan (JSON)")

    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Waktu Dibuat")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Waktu Diperbarui")

    def get_setting(self, key, default=None):
        if not self.extra_settings or not isinstance(self.extra_settings, dict):
            return default
        return self.extra_settings.get(key, default)

    class Meta:
        db_table = 'store_web_setting'
        ordering = ['-is_active', '-updated_at']
        verbose_name = 'Pengaturan Web'
        verbose_name_plural = 'Daftar Pengaturan Web'

    def __str__(self):
        status = " [Aktif]" if self.is_active else ""
        return f"{self.name}{status}"

    def save(self, *args, **kwargs):
        if self.is_active:
            # Pastikan hanya satu profil yang aktif
            WebSetting.objects.filter(is_active=True).exclude(pk=self.pk).update(is_active=False)
        super().save(*args, **kwargs)

    @property
    def whatsapp_number_clean(self):
        import re
        num = re.sub(r'[^0-9]', '', self.whatsapp_number or '')
        if num.startswith('0'):
            num = '62' + num[1:]
        return num or '6281356942724'

    def get_favicon_url(self):
        from django.templatetags.static import static
        import re
        if self.favicon:
            val = str(self.favicon).strip()
            if re.match(r'^https:/[^/]', val): val = 'https://' + val[7:]
            elif re.match(r'^http:/[^/]', val): val = 'http://' + val[6:]
            if val.startswith(('http://', 'https://')):
                return val
            try:
                return self.favicon.url
            except Exception:
                return val
        return static('img/logo.png')

    def get_logo_url(self):
        from django.templatetags.static import static
        import re
        if self.logo:
            val = str(self.logo).strip()
            if re.match(r'^https:/[^/]', val): val = 'https://' + val[7:]
            elif re.match(r'^http:/[^/]', val): val = 'http://' + val[6:]
            if val.startswith(('http://', 'https://')):
                return val
            try:
                return self.logo.url
            except Exception:
                return val
        return static('img/logo.png')

    def get_footer_logo_url(self):
        import re
        if self.footer_logo:
            val = str(self.footer_logo).strip()
            if re.match(r'^https:/[^/]', val): val = 'https://' + val[7:]
            elif re.match(r'^http:/[^/]', val): val = 'http://' + val[6:]
            if val.startswith(('http://', 'https://')):
                return val
            try:
                return self.footer_logo.url
            except Exception:
                return val
        return self.get_logo_url()

    @classmethod
    def get_active(cls):
        """Ambil pengaturan aktif. Jika belum ada di DB, buat pengaturan default otomatis."""
        try:
            setting = cls.objects.filter(is_active=True).first()
            if not setting:
                setting = cls.objects.first()
            if not setting:
                setting = cls.objects.create(
                    name="Pengaturan Standar (Default)",
                    is_active=True
                )
            return setting
        except Exception:
            # Fallback in-memory instance jika tabel belum dimigrasikan
            return cls(name="Pengaturan Standar (Default)", is_active=True)

