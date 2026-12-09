const source = document.getElementById("source");
const adminKey = document.getElementById("adminKey");
const fileInput = document.getElementById("scriptFile");
const fileName = document.getElementById("fileName");
const generate = document.getElementById("generate");
const statusBox = document.getElementById("status");
const result = document.getElementById("result");
const output = document.getElementById("output");
const copy = document.getElementById("copy");
const rawLink = document.getElementById("rawLink");

fileInput.addEventListener("change", () => {
  const file = fileInput.files && fileInput.files[0];
  fileName.textContent = file ? file.name : "Henüz dosya seçilmedi";
  if (file) source.value = "";
});

source.addEventListener("input", () => {
  if (source.value.trim()) {
    fileInput.value = "";
    fileName.textContent = "Metin kutusundaki kod kullanılacak";
  }
});

generate.addEventListener("click", async () => {
  const file = fileInput.files && fileInput.files[0];
  const text = source.value.trim();
  if (!file && !text) {
    statusBox.textContent = "Önce bir .lua/.txt dosyası seç veya kod yapıştır.";
    return;
  }
  if (file && file.size > 1024 * 1024) {
    statusBox.textContent = "Dosya 1 MB sınırını aşıyor.";
    return;
  }

  const form = new FormData();
  if (file) form.append("scriptFile", file);
  else form.append("source", source.value);

  generate.disabled = true;
  generate.textContent = "YÜKLENİYOR...";
  statusBox.textContent = "";
  result.classList.add("hidden");

  try {
    const response = await fetch("/api/upload", {
      method:"POST",
      headers:{ "x-admin-key": adminKey.value },
      body:form
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Yükleme başarısız.");
    output.value = data.loadstring;
    rawLink.href = data.rawUrl;
    result.classList.remove("hidden");
    statusBox.textContent = `Başarılı! Dosya ID: ${data.id}`;
  } catch (err) {
    statusBox.textContent = err.message || "Bir hata oluştu.";
  } finally {
    generate.disabled = false;
    generate.textContent = "GENERATE LOADSTRING";
  }
});

copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    copy.textContent = "KOPYALANDI ✓";
    setTimeout(() => copy.textContent = "KOPYALA", 1600);
  } catch {
    output.select();
    statusBox.textContent = "Metni seçtim; kopyalamak için uzun basıp Kopyala'ya dokun.";
  }
});
