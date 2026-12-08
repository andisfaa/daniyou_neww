/**
 * DaniyouStuff.co — Core Client Logic
 * Integrates Referensi_Frontend UI with Django Backend & Database
 */

(function () {
  'use strict';

  // ── Utility: Format Rupiah ──
  window.money = function (num) {
    var n = Number(num || 0);
    return 'Rp' + n.toLocaleString('id-ID');
  };

  // ── Utility: Toast Notification ──
  window.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(function () {
      t.classList.remove('show');
    }, 2800);
  };

  // ── CSRF Token Helper ──
  function getCookie(name) {
    var cookieValue = null;
    if (document.cookie && document.cookie !== '') {
      var cookies = document.cookie.split(';');
      for (var i = 0; i < cookies.length; i++) {
        var cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === (name + '=')) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  }
  var csrftoken = getCookie('csrftoken') || '';

  // ── Cart Drawer Management ──
  var cartDrawer = document.getElementById('cartDrawer');
  var cartBackdrop = document.getElementById('cartBackdrop');
  var closeCartBtn = document.getElementById('closeCart');
  var cartToggleBtn = document.getElementById('cartToggle');

  window.openCart = function () {
    if (cartDrawer) {
      cartDrawer.classList.add('show');
      window.refreshCartDrawer();
    }
  };

  window.closeCart = function () {
    if (cartDrawer) cartDrawer.classList.remove('show');
  };

  if (cartToggleBtn) cartToggleBtn.addEventListener('click', function(e) { e.preventDefault(); openCart(); });
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);

  // Refresh Cart Drawer from Django session
  window.refreshCartDrawer = function () {
    fetch('/cart/data/')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var itemsContainer = document.getElementById('cartItems');
        var subtotalEl = document.getElementById('cartSubtotal');
        var countBadge = document.getElementById('cartCount');
        var labelEl = document.getElementById('cartItemLabel');

        var cart = data.cart || [];
        var count = data.count || 0;
        var subtotal = data.subtotal || 0;

        if (countBadge) countBadge.textContent = count;
        if (labelEl) labelEl.textContent = '(' + count + ')';
        if (subtotalEl) subtotalEl.textContent = money(subtotal);

        if (!itemsContainer) return;

        if (!cart.length) {
          itemsContainer.innerHTML = '<div style="text-align:center;padding:48px 16px;color:var(--muted);"><span style="font-size:32px;display:block;margin-bottom:8px">🧺</span><strong style="display:block;font-size:14px;color:var(--ink)">Keranjang belanja kosong</strong><small style="font-size:11px">Pilih produk favoritmu dan masukkan ke keranjang.</small></div>';
          return;
        }

        var html = '';
        cart.forEach(function (item, idx) {
          var opts = item.options || {};
          var optText = [];
          if (opts.model) optText.push(opts.model);
          if (opts.warna) optText.push(opts.warna);
          if (opts.nama) optText.push('Nama: ' + opts.nama);
          if (opts.ucapan) optText.push('"' + opts.ucapan + '"');

          var imgSrc = item.image || '/static/img/LOGO%20DANIYOUSTUFF.CO.png';

          html += '<div class="cart-item" data-cart-index="' + idx + '">';
          html += '<img src="' + imgSrc + '" class="cart-item__img" alt="' + (item.name || '') + '" onerror="this.src=\'/static/img/LOGO%20DANIYOUSTUFF.CO.png\'">';
          html += '<div class="cart-item__info">';
          html += '<div class="cart-item__title">' + (item.name || 'Produk') + '</div>';
          if (optText.length) {
            html += '<div class="cart-item__opt">' + optText.join(' · ') + '</div>';
          }
          html += '<div class="cart-item__price">' + money(item.price) + '</div>';
          html += '<div class="cart-item__qty-row">';
          html += '<button type="button" class="cart-qty-btn" onclick="window.updateCartQty(' + idx + ', -1)">−</button>';
          html += '<span class="cart-qty-val">' + (item.qty || 1) + '</span>';
          html += '<button type="button" class="cart-qty-btn" onclick="window.updateCartQty(' + idx + ', 1)">+</button>';
          html += '<button type="button" class="cart-item__remove" onclick="window.removeCartItem(' + idx + ')">Hapus</button>';
          html += '</div>';
          html += '</div>';
          html += '</div>';
        });

        itemsContainer.innerHTML = html;
      })
      .catch(function (err) {
        console.error('Error fetching cart:', err);
      });
  };

  window.updateCartQty = function (index, delta) {
    fetch('/cart/update-qty/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrftoken
      },
      body: JSON.stringify({ index: index, delta: delta })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.success) {
          window.refreshCartDrawer();
        }
      });
  };

  window.removeCartItem = function (index) {
    fetch('/cart/remove/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrftoken
      },
      body: JSON.stringify({ index: index })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.success) {
          window.refreshCartDrawer();
          toast('Produk dihapus dari keranjang');
        }
      });
  };

  // ── Checkout Button in Drawer with Customization Check ──
  var checkoutBtn = document.getElementById('checkoutBtn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function (e) {
      window.handleCheckoutClick(e);
    });
  }

  // ── Product Customization Modal ──
  var activeProduct = null;
  var productModal = document.getElementById('productModal');

  window.openCustomizeModal = function (productId) {
    var p = null;
    if (window.DY_PRODUCTS && window.DY_PRODUCTS.length) {
      p = window.DY_PRODUCTS.find(function (x) {
        return String(x.id) === String(productId) || String(x.pk) === String(productId);
      });
    }

    if (!p) {
      // Direct navigate if not in memory
      window.location.href = '/product/' + productId + '/';
      return;
    }

    activeProduct = p;

    var titleEl = document.getElementById('modalProductTitle');
    var priceEl = document.getElementById('modalPrice');
    var previewEl = document.getElementById('modalPreview');
    var recipientInput = document.getElementById('customRecipient');
    var messageInput = document.getElementById('customMessage');
    var noteInput = document.getElementById('customNote');
    var shapeSelect = document.getElementById('customModel');

    if (titleEl) titleEl.textContent = 'Customize ' + p.name;
    if (priceEl) priceEl.textContent = money(p.price);
    if (recipientInput) recipientInput.value = '';
    if (messageInput) messageInput.value = '';
    if (noteInput) noteInput.value = '';

    if (shapeSelect && p.shape) {
      shapeSelect.value = p.shape === 'round' ? 'Round' : (p.shape === 'rect' ? 'Rectangle' : 'Arch');
    }

    // Render Preview
    if (previewEl) {
      var shapeClass = p.shape === 'round' ? 'round' : (p.shape === 'rect' ? 'rect' : '');
      var bgImg = p.image || '';
      var showTextOverlay = (p.allow_text_preview !== false);
      if (bgImg) {
        if (showTextOverlay) {
          previewEl.innerHTML = '<div class="product-art ' + shapeClass + '" style="background-image:url(\'' + bgImg + '\');background-size:cover;background-position:center;"><div class="art-inner"><span class="art-flower">❀</span><strong class="art-name" id="previewArtName">' + (p.name || '') + '</strong><span class="art-mini" id="previewArtMsg">with love</span></div></div>';
        } else {
          previewEl.innerHTML = '<div class="product-art ' + shapeClass + '" style="background-image:url(\'' + bgImg + '\');background-size:cover;background-position:center;"></div>';
        }
      } else {
        previewEl.innerHTML = '<div class="product-art ' + shapeClass + '"><div class="art-inner"><span class="art-flower">❀</span><strong class="art-name" id="previewArtName">' + (p.name || '') + '</strong><span class="art-caption">DaniyouStuff</span><span class="art-mini" id="previewArtMsg">with love</span></div></div>';
      }
    }

    if (productModal) productModal.classList.add('show');
  };

  // Add to cart from Customizer Modal
  var addCustomizedBtn = document.getElementById('addCustomized');
  if (addCustomizedBtn) {
    addCustomizedBtn.addEventListener('click', function () {
      if (!activeProduct) return;

      var shape = document.getElementById('customModel')?.value || 'Arch';
      var color = document.getElementById('customColor')?.value || 'Ivory & brown';
      var recipient = document.getElementById('customRecipient')?.value || '';
      var msg = document.getElementById('customMessage')?.value || '';
      var note = document.getElementById('customNote')?.value || '';

      var options = {
        model: shape,
        warna: color,
        nama: recipient,
        ucapan: msg,
        catatan: note
      };

      fetch('/cart/add/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrftoken
        },
        body: JSON.stringify({
          product_id: activeProduct.id || activeProduct.pk,
          price: activeProduct.price,
          options: options
        })
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) {
            if (productModal) productModal.classList.remove('show');
            toast('Produk custom ditambahkan ke keranjang!');
            openCart();
          } else {
            toast(data.message || 'Gagal menambahkan produk');
          }
        })
        .catch(function (err) {
          console.error(err);
          toast('Terjadi kesalahan.');
        });
    });
  }

  // ── Shape & Color Image Mappings ──
  var shapeDefaultImages = {
    round: '/media/products/bulat-1.jpeg',
    arch: '/media/products/kubah-1.jpeg',
    rect: '/media/products/besar-1.jpeg',
    flowerbox: '/media/products/flowerbox-1.jpeg'
  };

  var shapeColorImages = {
    round: {
      'Ivory Cream': '/media/products/bulat-2.jpeg',
      'Terracotta Red': '/media/products/bulat-1.jpeg',
      'Blush Pink': '/media/products/bulat-3.jpeg',
      'Sage Green': '/media/products/bulat-4.jpeg',
      'Classic Navy': '/media/products/bulat-5.jpeg',
      'Lilac Lavender': '/media/products/bulat-6.jpeg'
    },
    arch: {
      'Ivory Cream': '/media/products/kubah-2.jpeg',
      'Terracotta Red': '/media/products/kubah-3.jpeg',
      'Blush Pink': '/media/products/kubah-1.jpeg',
      'Sage Green': '/media/products/kubah-4.jpeg',
      'Classic Navy': '/media/products/kubah-5.jpeg',
      'Lilac Lavender': '/media/products/kubah-6.jpeg'
    },
    rect: {
      'Ivory Cream': '/media/products/besar-2.jpeg',
      'Terracotta Red': '/media/products/besar-1.jpeg',
      'Blush Pink': '/media/products/besar-3.jpeg',
      'Sage Green': '/media/products/besar-4.jpeg',
      'Classic Navy': '/media/products/besar-1.jpeg',
      'Lilac Lavender': '/media/products/besar-2.jpeg'
    },
    flowerbox: {
      'Ivory Cream': '/media/products/flowerbox-2.jpeg',
      'Terracotta Red': '/media/products/flowerbox-1.jpeg',
      'Blush Pink': '/media/products/flowerbox-1.jpeg',
      'Sage Green': '/media/products/flowerbox-2.jpeg',
      'Classic Navy': '/media/products/flowerbox-1.jpeg',
      'Lilac Lavender': '/media/products/flowerbox-2.jpeg'
    }
  };

  function normalizeCardShape(shape) {
    var s = String(shape || '').toLowerCase();
    if (s.includes('bulat') || s === 'round') return 'round';
    if (s.includes('kubah') || s === 'dome' || s === 'arch') return 'arch';
    if (s.includes('persegi') || s.includes('besar') || s === 'rect' || s === 'large') return 'rect';
    if (s.includes('flowerbox') || s === 'box') return 'flowerbox';
    return 'custom';
  }

  // ── Card Shape & Color Interactive Swatches ──
  window.selectCardShape = function (productId, shapeLabel, btn) {
    var card = btn.closest('.product-card');
    if (!card) return;
    card.querySelectorAll('.shape-pill').forEach(function (p) { p.classList.remove('active'); });
    btn.classList.add('active');
    card.dataset.selectedShape = shapeLabel;

    var shapeKey = normalizeCardShape(shapeLabel);
    var curColor = card.dataset.selectedColor || 'Ivory Cream';
    var newImg = (shapeColorImages[shapeKey] && shapeColorImages[shapeKey][curColor]) || shapeDefaultImages[shapeKey] || card.dataset.productImage;

    var art = card.querySelector('.product-art');
    if (art) {
      art.classList.remove('round', 'arch', 'rect', 'flowerbox');
      if (shapeKey !== 'custom') art.classList.add(shapeKey);
      art.setAttribute('data-shape', shapeKey);
      if (newImg) {
        art.style.backgroundImage = "url('" + newImg + "')";
        art.style.backgroundSize = "cover";
        art.style.backgroundPosition = "center 25%";
      }
    }
    if (newImg) card.dataset.productImage = newImg;
  };

  window.selectCardColor = function (productId, colorName, colorHex, btn) {
    var card = btn.closest('.product-card');
    if (!card) return;
    card.querySelectorAll('.color-dot').forEach(function (d) { d.classList.remove('active'); });
    btn.classList.add('active');
    card.dataset.selectedColor = colorName;

    var rawShape = card.dataset.selectedShape || (card.querySelector('.product-art') ? card.querySelector('.product-art').getAttribute('data-shape') : 'arch') || 'arch';
    var curShape = normalizeCardShape(rawShape);
    var newImg = (shapeColorImages[curShape] && shapeColorImages[curShape][colorName]) || shapeDefaultImages[curShape] || card.dataset.productImage;

    var art = card.querySelector('.product-art');
    if (art) {
      if (newImg) {
        art.style.backgroundImage = "url('" + newImg + "')";
        art.style.backgroundSize = "cover";
        art.style.backgroundPosition = "center 25%";
      }
      art.style.borderColor = colorHex;
      art.style.boxShadow = '0 12px 28px ' + colorHex + '66';
    }
    card.dataset.productImage = newImg;
  };

  // ── Tap on mobile to reveal actions overlay ──
  document.addEventListener('click', function (e) {
    var card = e.target.closest('.product-card');
    document.querySelectorAll('.product-card.show-actions').forEach(function (c) {
      if (c !== card) c.classList.remove('show-actions');
    });
    if (card && !e.target.closest('.action-btn') && !e.target.closest('.shape-pill') && !e.target.closest('.color-dot')) {
      card.classList.toggle('show-actions');
    }
  });

  // ── Fly to Cart Animation ──
  window.triggerFlyToCartAnimation = function (sourceEl) {
    var target = document.getElementById('cartToggle') || document.querySelector('.cart-count');
    if (!sourceEl || !target) return;

    var sRect = sourceEl.getBoundingClientRect();
    var tRect = target.getBoundingClientRect();

    var ghost = document.createElement('div');
    ghost.className = 'flying-cart-ghost';

    var bgImg = window.getComputedStyle(sourceEl).backgroundImage;
    if (bgImg && bgImg !== 'none') {
      ghost.style.backgroundImage = bgImg;
      ghost.style.backgroundSize = 'cover';
      ghost.style.backgroundPosition = 'center';
    } else {
      var img = sourceEl.querySelector('img');
      if (img && img.src) {
        ghost.style.backgroundImage = 'url("' + img.src + '")';
        ghost.style.backgroundSize = 'cover';
        ghost.style.backgroundPosition = 'center';
      } else {
        ghost.style.background = 'var(--brown)';
      }
    }

    var startX = sRect.left + (sRect.width / 2) - 30;
    var startY = sRect.top + (sRect.height / 2) - 30;
    var targetX = tRect.left + (tRect.width / 2) - 15;
    var targetY = tRect.top + (tRect.height / 2) - 15;

    ghost.style.left = startX + 'px';
    ghost.style.top = startY + 'px';
    ghost.style.width = '60px';
    ghost.style.height = '60px';
    ghost.style.opacity = '1';
    ghost.style.transform = 'scale(1)';

    document.body.appendChild(ghost);
    void ghost.offsetWidth; // Force reflow

    ghost.style.left = targetX + 'px';
    ghost.style.top = targetY + 'px';
    ghost.style.transform = 'scale(0.18) rotate(24deg)';
    ghost.style.opacity = '0.25';

    setTimeout(function () {
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      target.classList.remove('cart-bounce');
      void target.offsetWidth;
      target.classList.add('cart-bounce');
    }, 750);
  };

  // ── Fly Add to Cart with Undo Toast ──
  var undoToastTimer = null;

  window.showUndoToast = function (msg) {
    var toastEl = document.getElementById('cartUndoToast');
    var msgEl = document.getElementById('cartUndoMsg');
    var undoBtn = document.getElementById('cartUndoBtn');

    if (!toastEl) return;

    if (msgEl) msgEl.textContent = msg;
    toastEl.classList.add('show');

    clearTimeout(undoToastTimer);
    undoToastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 6000);

    if (undoBtn) {
      undoBtn.onclick = function () {
        toastEl.classList.remove('show');
        clearTimeout(undoToastTimer);

        fetch('/cart/data/')
          .then(function (r) { return r.json(); })
          .then(function (cData) {
            var cart = cData.cart || [];
            if (cart.length > 0) {
              var lastIdx = cart.length - 1;
              window.removeCartItem(lastIdx);
              toast('Penambahan produk telah dibatalkan');
            }
          });
      };
    }
  };

  window.flyAddToCart = function (productId, btn, e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }

    var card = btn ? btn.closest('.product-card') : document.querySelector('[data-product-id="' + productId + '"]');
    var pName = card ? (card.dataset.productName || 'Papan Akrilik') : 'Papan Akrilik';
    var pPrice = card ? Number(card.dataset.productPrice || 0) : 0;
    var shape = card ? (card.dataset.selectedShape || 'arch') : 'arch';
    var color = card ? (card.dataset.selectedColor || 'Ivory Cream') : 'Ivory Cream';

    var artEl = card ? (card.querySelector('.product-art') || card.querySelector('.product-thumb') || btn) : btn;
    window.triggerFlyToCartAnimation(artEl);

    var options = {
      model: shape,
      warna: color
    };

    fetch('/cart/add/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrftoken
      },
      body: JSON.stringify({
        product_id: productId,
        price: pPrice,
        options: options
      })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.success) {
          var countBadge = document.getElementById('cartCount');
          if (countBadge) countBadge.textContent = data.count || (Number(countBadge.textContent || 0) + 1);
          window.showUndoToast('🌸 ' + pName + ' berhasil masuk keranjang');
        } else {
          toast(data.message || 'Gagal menambahkan produk');
        }
      })
      .catch(function () {
        toast('Terjadi kesalahan jaringan');
      });
  };

  window.quickAddToCart = window.flyAddToCart;

  // ── Customization Check Before Checkout ──
  window.handleCheckoutClick = function (e) {
    if (e) e.preventDefault();

    fetch('/cart/data/')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var cart = data.cart || [];
        if (!cart.length) {
          toast('Keranjang belanja Anda masih kosong');
          return;
        }

        // Check if any board has no customized name
        var uncustomizedItem = cart.find(function (item) {
          var opts = item.options || {};
          return !opts.nama || String(opts.nama).trim() === '';
        });

        if (uncustomizedItem) {
          var promptModal = document.getElementById('customizationPromptModal');
          if (promptModal) {
            promptModal.classList.add('show');

            var custBtn = document.getElementById('promptCustomizeNowBtn');
            var skipBtn = document.getElementById('promptSkipCustomizeBtn');

            if (custBtn) {
              custBtn.onclick = function () {
                promptModal.classList.remove('show');
                closeCart();
                if (uncustomizedItem.id) {
                  window.location.href = '/product/' + uncustomizedItem.id + '/?action=customize';
                } else {
                  window.location.href = '/catalog/#custom';
                }
              };
            }

            if (skipBtn) {
              skipBtn.onclick = function () {
                promptModal.classList.remove('show');
                window.location.href = '/checkout/';
              };
            }
            return;
          }
        }

        // All items have customization or user skipped
        window.location.href = '/checkout/';
      })
      .catch(function () {
        window.location.href = '/checkout/';
      });
  };

  // ── Modal Close triggers ──
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var modalId = btn.getAttribute('data-close');
      var m = document.getElementById(modalId);
      if (m) m.classList.remove('show');
    });
  });

  // ── Account Modal & Auth ──
  var accountBtn = document.getElementById('accountBtn');
  var accountModal = document.getElementById('accountModal');
  var userDashboard = document.getElementById('userDashboard');

  if (accountBtn) {
    accountBtn.addEventListener('click', function (e) {
      // Check if user is logged in
      var isAuth = document.body.getAttribute('data-authenticated') === 'true';
      var isStaff = document.body.getAttribute('data-is-staff') === 'true';
      if (isAuth) {
        if (isStaff) {
          // Admin langsung diarahkan ke Dashboard Admin (Admin Studio)
          window.location.href = '/admin-dashboard/';
          return;
        }
        e.preventDefault();
        if (userDashboard) userDashboard.classList.add('show');
        else window.location.href = '/akun/';
      } else {
        e.preventDefault();
        if (accountModal) accountModal.classList.add('show');
        else window.location.href = '/login/';
      }
    });
  }

  // Login Tabs Switcher
  var loginTabs = document.querySelectorAll('[data-logintab]');
  loginTabs.forEach(function (tabBtn) {
    tabBtn.addEventListener('click', function () {
      loginTabs.forEach(function (b) { b.classList.remove('active'); });
      tabBtn.classList.add('active');
      var mode = tabBtn.getAttribute('data-logintab');
      var nameField = document.getElementById('accountNameField');
      var phoneField = document.getElementById('accountPhoneField');
      var submitBtn = document.getElementById('accountSubmit');

      if (mode === 'register') {
        if (nameField) nameField.style.display = 'block';
        if (phoneField) phoneField.style.display = 'block';
        if (submitBtn) submitBtn.textContent = 'Create account →';
      } else {
        if (nameField) nameField.style.display = 'none';
        if (phoneField) phoneField.style.display = 'none';
        if (submitBtn) submitBtn.textContent = 'Sign in →';
      }
    });
  });

  // Account Form Submit (Login / Register via AJAX)
  var accountForm = document.getElementById('accountForm');
  if (accountForm) {
    accountForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var activeTab = document.querySelector('[data-logintab].active')?.getAttribute('data-logintab') || 'login';
      var email = document.getElementById('accountEmail')?.value || '';
      var password = document.getElementById('accountPassword')?.value || '';
      var name = document.getElementById('accountName')?.value || '';
      var phone = document.getElementById('accountPhone')?.value || '';

      var url = activeTab === 'register' ? '/register/' : '/login/';
      var payload = { email: email, password: password, name: name, phone: phone };

      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrftoken,
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) {
            toast(activeTab === 'register' ? 'Akun berhasil dibuat!' : 'Berhasil masuk!');
            setTimeout(function () {
              window.location.reload();
            }, 600);
          } else {
            toast(data.message || 'Gagal autentikasi');
          }
        })
        .catch(function () {
          toast('Terjadi kesalahan jaringan.');
        });
    });
  }

  // ── Order Tracking Dynamic Renderer ──
  var trackForm = document.getElementById('trackForm');
  if (trackForm) {
    trackForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = document.getElementById('trackingCode')?.value.trim();
      if (!code) return;

      var resultContainer = document.getElementById('trackResult');
      if (resultContainer) {
        resultContainer.innerHTML = '<div style="text-align:center;padding:24px;"><span class="spinner" style="font-size:24px">⏳</span><p style="color:var(--muted);font-size:12px;margin-top:6px">Mencari pesanan...</p></div>';
      }

      fetch('/track/?json=1&order_code=' + encodeURIComponent(code))
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!resultContainer) return;
          if (data.success && data.order) {
            var o = data.order;
            var step = o.step || 1;
            var statuses = ['Pesanan diterima', 'Sedang diproses', 'Dalam pengiriman', 'Pesanan selesai'];

            var card = '<div class="track-card">';
            card += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">';
            card += '<div><span class="eyebrow">Kode Pesanan</span><h3 style="font-family:var(--serif);font-size:24px;margin:4px 0;color:var(--ink);">' + o.code + '</h3>';
            card += '<p style="font-size:11px;color:var(--muted);margin:0;">Atas nama ' + o.name + ' · ' + o.date + '</p></div>';
            card += '<span class="status ' + (step === 4 ? 'green' : (step === 3 ? 'blue' : '')) + '">' + o.status + '</span>';
            card += '</div>';

            card += '<div class="track-steps">';
            statuses.forEach(function (s, i) {
              card += '<div class="track-step ' + (i < step ? 'done' : '') + '"><i></i><span>' + s + '</span></div>';
            });
            card += '</div>';

            card += '<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">';
            card += '<div><small style="display:block;color:var(--muted);font-size:10px;">Total Tagihan</small><strong style="font-family:var(--serif);font-size:18px;color:var(--ink);">' + o.total_fmt + '</strong></div>';
            if (o.payment_status === 'pending') {
              card += '<a href="/order/' + o.code + '/" class="btn btn-small">Bayar Sekarang →</a>';
            } else {
              card += '<span class="status green">LUNAS</span>';
            }
            card += '</div>';

            card += '</div>';
            resultContainer.innerHTML = card;
          } else {
            resultContainer.innerHTML = '<div class="track-card" style="text-align:center;padding:32px 16px;"><strong style="font:400 20px var(--serif);color:var(--ink);display:block;margin-bottom:6px">Pesanan Tidak Ditemukan</strong><p style="margin:0;color:var(--muted);font-size:12px">Pastikan kode pesanan Anda sudah benar (contoh: DNY-261129-DEB5).</p></div>';
          }
        })
        .catch(function () {
          if (resultContainer) {
            resultContainer.innerHTML = '<div class="track-card" style="text-align:center;padding:24px;"><p style="color:var(--muted);font-size:12px">Gagal memuat status pesanan.</p></div>';
          }
        });
    });
  }

  // ── Mobile Menu Toggle ──
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      mobileNav.classList.toggle('show');
    });
  }

  // ── Dashboard Close Buttons ──
  document.querySelectorAll('[data-dashboard-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-dashboard-close');
      var el = document.getElementById(id);
      if (el) el.classList.remove('show');
    });
  });

  // ── Reveal on Scroll (IntersectionObserver) ──
  var observer = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      observer.observe(el);
    });
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  // Auto initialize cart count on page load
  window.addEventListener('DOMContentLoaded', function () {
    window.refreshCartDrawer();
  });

})();
