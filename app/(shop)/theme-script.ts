// Runs before paint so the saved or system theme applies without a flash.
export const themeScript = `(function(){var t;try{t=localStorage.getItem("elyteelevn-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;
