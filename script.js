const API_TOKEN = 'e9c0b17d2e7ebfd32f928e6267196072';

const dinleButonu = document.getElementById('dinle-butonu');
const dinlemeAlani = document.getElementById('dinleme-alani');
const durumMetni = document.getElementById('durum-metni');
const butonIkonu = document.getElementById('buton-ikonu');

const sonucKutusu = document.getElementById('sonuc-kutusu');
const hataKutusu = document.getElementById('hata-kutusu');
const hataMesaji = document.getElementById('hata-mesaji');

let kayitYapiyorMu = false;
let sesKaydedici = null;
let sesParcalari = [];
let kayitSuresi = null;

dinleButonu.addEventListener('click', () => {
    if (!kayitYapiyorMu) {
        dinlemeyeBasla();
    } else {
        dinlemeyiDurdur();
    }
});

async function dinlemeyeBasla() {
    try {
        const mikrofonaErisim = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        
        sesKaydedici = new MediaRecorder(mikrofonaErisim);
        sesParcalari = [];

        sesKaydedici.ondataavailable = (olay) => {
            if (olay.data.size > 0) sesParcalari.push(olay.data);
        };

        sesKaydedici.onstop = apiyeGonder;

        sesKaydedici.start();
        arayuzuDinlemeModunaAl();
        kayitYapiyorMu = true;

        kayitSuresi = setTimeout(() => {
            dinlemeyiDurdur();
        }, 8000);

    } catch (hata) {
        console.error("Mikrofon hatası:", hata);
        alert("Mikrofon izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.");
    }
}

function dinlemeyiDurdur() {
    if (sesKaydedici && sesKaydedici.state !== "inactive") {
        sesKaydedici.stop();
        sesKaydedici.stream.getTracks().forEach(track => track.stop());
    }
    clearTimeout(kayitSuresi);
    kayitYapiyorMu = false;
}

async function apiyeGonder() {
    arayuzuBeklemeModunaAl();

    const sesDosyasi = new Blob(sesParcalari, { type: 'audio/webm' }); 
    
    const veri = new FormData();
    veri.append('api_token', API_TOKEN);
    veri.append('file', sesDosyasi);
    veri.append('return', 'apple_music,spotify');

    try {
        const cevap = await fetch('https://api.audd.io/', {
            method: 'POST',
            body: veri
        });
        
        const gelenVeri = await cevap.json();
        console.log("Gelen Yanıt:", gelenVeri);

        if (gelenVeri.status === "success") {
            if (gelenVeri.result) {
                sarkiyiEkranaBas(gelenVeri.result);
            } else {
                hatayiEkranaBas("Şarkı eşleştirilemedi. Lütfen müziğin net duyulduğundan emin olun.");
            }
        } else {
            hatayiEkranaBas(gelenVeri.error.error_message || "Sunucu ile iletişim kurulamadı.");
        }

    } catch (hata) {
        console.error("Bağlantı Hatası:", hata);
        hatayiEkranaBas("İnternet bağlantınızı kontrol edip tekrar deneyin.");
    }
}

function arayuzuDinlemeModunaAl() {
    dinlemeAlani.classList.add('aktif-dinleme');
    butonIkonu.classList.replace('fa-microphone', 'fa-ear-listen');
    sonucKutusu.classList.add('gizli');
    hataKutusu.classList.add('gizli');
    
    durumMetni.innerHTML = `
        <h2 style="font-size: 30px; font-weight: bold; color: white; margin-bottom: 8px;">Dinleniyor...</h2>
        <p style="color: #f87171; font-size: 14px;">Müziğin sesine yaklaşın</p>
    `;
}

function arayuzuBeklemeModunaAl() {
    dinlemeAlani.classList.remove('aktif-dinleme');
    butonIkonu.classList.replace('fa-ear-listen', 'fa-spinner');
    butonIkonu.classList.add('fa-spin');
    
    durumMetni.innerHTML = `
        <h2 style="font-size: 30px; font-weight: bold; color: #ef4444; margin-bottom: 8px;">Analiz Ediliyor</h2>
        <p style="color: #9ca3af; font-size: 14px;">Ses izi aranıyor...</p>
    `;
}

function sarkiyiEkranaBas(sonuc) {
    butonIkonu.classList.remove('fa-spin');
    butonIkonu.classList.replace('fa-spinner', 'fa-microphone');
    dinlemeAlani.style.display = 'none'; 
    durumMetni.style.display = 'none';
    
    document.getElementById('sarki-adi').innerText = sonuc.title;
    document.getElementById('sanatci-adi').innerText = sonuc.artist;
    
    let kapakResmi = `https://placehold.co/400x400/171717/dc2626?text=${encodeURIComponent(sonuc.artist)}`;
    
    if (sonuc.apple_music && sonuc.apple_music.artwork && sonuc.apple_music.artwork.url) {
        kapakResmi = sonuc.apple_music.artwork.url.replace('{w}', '400').replace('{h}', '400');
    } else if (sonuc.spotify && sonuc.spotify.album && sonuc.spotify.album.images && sonuc.spotify.album.images.length > 0) {
        kapakResmi = sonuc.spotify.album.images[0].url;
    }
    
    document.getElementById('album-resmi').src = kapakResmi;

    const aramaSorgusu = encodeURIComponent(`${sonuc.artist} ${sonuc.title}`);
    document.getElementById('youtube-linki').href = `https://duckduckgo.com/?q=!yt+${aramaSorgusu}`;

    sonucKutusu.classList.remove('gizli');
}

function hatayiEkranaBas(mesaj) {
    butonIkonu.classList.remove('fa-spin');
    butonIkonu.classList.replace('fa-spinner', 'fa-microphone');
    dinlemeAlani.style.display = 'none'; 
    durumMetni.style.display = 'none';

    hataMesaji.innerText = mesaj;
    hataKutusu.classList.remove('gizli');
}

document.getElementById('sifirla-butonu').addEventListener('click', uygulamayiSifirla);
document.getElementById('hata-sifirla-butonu').addEventListener('click', uygulamayiSifirla);

function uygulamayiSifirla() {
    sonucKutusu.classList.add('gizli');
    hataKutusu.classList.add('gizli');
    
    dinlemeAlani.style.display = 'flex';
    durumMetni.style.display = 'flex';
    
    durumMetni.innerHTML = `
        <h2 class="baslik-gradyan">Müziği Dinlet</h2>
        <p class="alt-metin">Şarkıyı bulmak için mikrofona dokunun.</p>
    `;
}
