
// RAYS PROTECTOR UI. Existing upload/Loadstring flow remains available.
const source=document.getElementById("source"),fileInput=document.getElementById("scriptFile"),fileName=document.getElementById("fileName"),generate=document.getElementById("generate"),statusBox=document.getElementById("status"),result=document.getElementById("result"),output=document.getElementById("output"),copy=document.getElementById("copy"),rawLink=document.getElementById("rawLink");
const menuToggle=document.getElementById("menuToggle"),sidebar=document.getElementById("sidebar"),navItems=document.querySelectorAll(".nav-item"),homeView=document.getElementById("homeView"),obfuscateView=document.getElementById("obfuscateView");

function setView(view){
    const obf=view==="obfuscate";
    homeView.classList.toggle("active",!obf);
    obfuscateView.classList.toggle("active",obf);
    navItems.forEach(item=>item.classList.toggle("active",item.dataset.view===view));
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded","false");
}

navItems.forEach(item=>item.addEventListener("click",()=>setView(item.dataset.view)));

menuToggle.addEventListener("click",()=>{
    const open=document.body.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded",String(open));
});

document.addEventListener("click",event=>{
    if(innerWidth<=760&&document.body.classList.contains("menu-open")&&!sidebar.contains(event.target)&&!menuToggle.contains(event.target)){
        document.body.classList.remove("menu-open");
        menuToggle.setAttribute("aria-expanded","false");
    }
});

fileInput.addEventListener("change",()=>{
    const file=fileInput.files&&fileInput.files[0];
    fileName.textContent=file?file.name:"Henüz dosya seçilmedi";
    if(file)source.value="";
});

source.addEventListener("input",()=>{
    if(source.value.trim()){
        fileInput.value="";
        fileName.textContent="Metin kutusundaki kod kullanılacak";
    }
});

generate.addEventListener("click",async()=>{
    const file=fileInput.files&&fileInput.files[0],text=source.value.trim();

    if(!file&&!text){
        statusBox.textContent="Önce bir .lua/.txt dosyası seç veya kod yapıştır.";
        return;
    }

    if(file&&file.size>1024*1024){
        statusBox.textContent="Dosya 1 MB sınırını aşıyor.";
        return;
    }

    const form=new FormData();
    if(file)form.append("scriptFile",file);
    else form.append("source",source.value);

    generate.disabled=true;
    generate.textContent="YÜKLENİYOR...";
    statusBox.textContent="";
    result.classList.add("hidden");

    try{
        const response=await fetch("/api/upload",{method:"POST",body:form});
        const data=await response.json();

        if(!response.ok)throw new Error(data.error||"Yükleme başarısız.");

        output.value=data.loadstring;

        // Mavi bağlantı artık sitenin ana sayfasını açar.
        rawLink.href=window.location.origin+"/";
        rawLink.target="_blank";
        rawLink.rel="noopener noreferrer";

        result.classList.remove("hidden");
        statusBox.textContent=`Başarılı! Dosya ID: ${data.id}`;
    }catch(err){
        statusBox.textContent=err.message||"Bir hata oluştu.";
    }finally{
        generate.disabled=false;
        generate.innerHTML='<span>GENERATE LOADSTRING</span><span class="button-arrow">↗</span>';
    }
});

copy.addEventListener("click",async()=>{
    try{
        await navigator.clipboard.writeText(output.value);
        copy.textContent="KOPYALANDI ✓";
        setTimeout(()=>copy.textContent="KOPYALA",1600);
    }catch{
        output.select();
        statusBox.textContent="Metni seçtim; kopyalamak için uzun basıp Kopyala'ya dokun.";
    }
});

const obfEngine=document.getElementById("obfEngine"),obfSource=document.getElementById("obfSource"),obfFile=document.getElementById("obfFile"),obfFileName=document.getElementById("obfFileName"),obfPreset=document.getElementById("obfPreset"),obfRun=document.getElementById("obfRun"),obfStatus=document.getElementById("obfStatus"),obfResult=document.getElementById("obfResult"),obfOutput=document.getElementById("obfOutput"),obfCopy=document.getElementById("obfCopy"),obfDownload=document.getElementById("obfDownload"),obfStats=document.getElementById("obfStats");

obfFile.addEventListener("change",()=>{
    const file=obfFile.files&&obfFile.files[0];
    obfFileName.textContent=file?file.name:"Henüz .lua dosyası seçilmedi";
    if(file)obfSource.value="";
});

obfSource.addEventListener("input",()=>{
    if(obfSource.value.trim()){
        obfFile.value="";
        obfFileName.textContent="Metin kutusundaki kod kullanılacak";
    }
});

obfRun.addEventListener("click",async()=>{
    const file=obfFile.files&&obfFile.files[0],code=obfSource.value;

    if(!file&&!code.trim()){
        obfStatus.textContent="Bir .lua dosyası seç veya Luau kodunu yapıştır.";
        return;
    }

    if(file&&file.size>1024*1024){
        obfStatus.textContent="Dosya 1 MB sınırını aşıyor.";
        return;
    }

    const form=new FormData();
    if(file)form.append("scriptFile",file);
    else form.append("source",code);

    form.append("preset",obfPreset.value);
    form.append("engine",obfEngine.value);

    obfRun.disabled=true;
    obfRun.textContent="PROCESSING...";
    obfStatus.textContent=(obfEngine.value==="mjolnir"?"Mjolnir deneysel dönüşümü":"Prometheus Luau dönüşümü")+" çalışıyor...";
    obfResult.classList.add("hidden");

    try{
        const response=await fetch("/api/obfuscate",{method:"POST",body:form});
        const data=await response.json();

        if(!response.ok)throw new Error(data.error||"Obfuscate işlemi başarısız.");

        obfOutput.value=data.output||"";
        const stats=data.stats||{};
        obfStats.replaceChildren();

        [["Engine",stats.engine],["Preset",stats.preset],["Input",stats.originalBytes==null?undefined:`${stats.originalBytes} bytes`],["Output",stats.outputBytes==null?undefined:`${stats.outputBytes} bytes`]].forEach(([label,value])=>{
            if(value===undefined)return;
            const pill=document.createElement("span");
            pill.className="stat-pill";
            pill.textContent=`${label}: ${value}`;
            obfStats.appendChild(pill);
        });

        obfResult.classList.remove("hidden");
        obfStatus.textContent="İşlem tamamlandı. Çıktıyı Roblox'ta test et.";
    }catch(err){
        obfStatus.textContent=err.message||"Bir hata oluştu.";
    }finally{
        obfRun.disabled=false;
        obfRun.innerHTML='<span>OBFUSCATE CODE</span><span class="button-arrow">✦</span>';
    }
});

obfCopy.addEventListener("click",async()=>{
    try{
        await navigator.clipboard.writeText(obfOutput.value);
        obfCopy.textContent="KOPYALANDI ✓";
        setTimeout(()=>obfCopy.textContent="ÇIKTIYI KOPYALA",1600);
    }catch{
        obfOutput.select();
        obfStatus.textContent="Çıktıyı seçtim; kopyalamak için uzun basıp Kopyala'ya dokun.";
    }
});

obfDownload.addEventListener("click",()=>{
    const blob=new Blob([obfOutput.value],{type:"text/plain;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    const base=(obfFile.files&&obfFile.files[0]?obfFile.files[0].name.replace(/\.lua$/i,""):"rays-script");
    a.href=url;
    a.download=`${base}.obfuscated.lua`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
});
          
