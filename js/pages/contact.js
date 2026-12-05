(function() {
        if (window.QFLOW_URLS) {
          const phoneText = document.getElementById("salesPhoneText");
          const phoneLink = document.getElementById("salesPhoneLink");
          const waBtn = document.getElementById("salesWhatsAppBtn");
          if (phoneText && window.QFLOW_URLS.whatsappNumber) {
            phoneText.textContent = window.QFLOW_URLS.whatsappNumber;
          }
          if (phoneLink && window.QFLOW_URLS.whatsappSalesUrl) {
            phoneLink.href = window.QFLOW_URLS.whatsappSalesUrl;
          }
          if (waBtn && window.QFLOW_URLS.whatsappSalesUrl) {
            waBtn.href = window.QFLOW_URLS.whatsappSalesUrl;
          }
        }
      })();