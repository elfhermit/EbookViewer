// 電子書瀏覽器主要功能
class EbookViewer {
    constructor() {
        // 初始化變數
        this.documentData = null;
        this.pagesData = null;
        this.sessionData = null;
        this.currentPageIndex = 0;
        this.currentZoom = 100;
        this.currentRotation = 0;
        this.isLoading = false;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.imageStartX = 0;
        this.imageStartY = 0;
        
        // DOM 元素
        this.imageElement = document.getElementById('ImageObject');
        this.loadingOverlay = document.getElementById('loading_overlay');
        this.zoomSlider = document.getElementById('obj_size_slider');
        this.scaleInfo = document.getElementById('scale_info');
        this.pageSelect = document.getElementById('img_jump');
        this.pageNum = document.getElementById('img_num');
        this.leftButton = document.getElementById('onimg_left');
        this.rightButton = document.getElementById('onimg_right');
        
        // 初始化
        this.init();
    }
    
    async init() {
        try {
            // 載入JSON資料
            await this.loadData();
            
            // 設置事件監聽器
            this.setupEventListeners();
            
            // 渲染初始頁面
            this.renderUserInfo();
            this.renderDocumentInfo();
            this.renderPageSelector();
            this.loadCurrentPage();
            
        } catch (error) {
            console.error('初始化失敗:', error);
            this.showMessage('系統錯誤', '無法載入資料，請重新整理頁面');
        }
    }
    
    async loadData() {
        try {
            // 使用 fetch 載入 JSON 檔案
            const [documentResponse, pagesResponse, sessionResponse] = await Promise.all([
                fetch('data/document.json'),
                fetch('data/pages.json'),
                fetch('data/session.json')
            ]);
            
            this.documentData = await documentResponse.json();
            this.pagesData = await pagesResponse.json();
            this.sessionData = await sessionResponse.json();
            
        } catch (error) {
            console.error('載入資料失敗:', error);
            throw error;
        }
    }
    
    setupEventListeners() {
        // 縮放滑桿
        this.zoomSlider.addEventListener('input', (e) => {
            this.currentZoom = parseInt(e.target.value);
            this.updateImageTransform();
            this.scaleInfo.textContent = `x ${(this.currentZoom / 100).toFixed(1)}`;
        });
        
        // 旋轉按鈕
        document.querySelectorAll('.act_rotate_image').forEach(button => {
            button.addEventListener('click', (e) => {
                const mode = e.currentTarget.getAttribute('data-mode');
                this.rotateImage(mode);
            });
        });
        
        // 頁面選擇器
        this.pageSelect.addEventListener('change', (e) => {
            const selectedPageId = e.target.value;
            const pageIndex = this.pagesData.pages.findIndex(page => page.page_id === selectedPageId);
            if (pageIndex !== -1) {
                this.currentPageIndex = pageIndex;
                this.loadCurrentPage();
            }
        });
        
        // 翻頁按鈕
        this.leftButton.addEventListener('click', () => this.previousPage());
        this.rightButton.addEventListener('click', () => this.nextPage());
        
        // 鍵盤快捷鍵
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.previousPage();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.nextPage();
                    break;
                case '+':
                case '=':
                    e.preventDefault();
                    this.zoomIn();
                    break;
                case '-':
                    e.preventDefault();
                    this.zoomOut();
                    break;
            }
        });
        
        // 滑鼠滾輪縮放
        this.imageElement.parentElement.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -10 : 10;
            this.changeZoom(delta);
        });
        
        // 圖片拖曳功能
        this.setupImageDragging();
        
        // 系統回報功能
        this.setupFeedback();
        
        // 下載功能
        this.setupDownload();
        
        // 列印功能
        this.setupPrint();
        
        // 引用資訊複製
        this.setupCitation();
    }
    
    setupImageDragging() {
        this.imageElement.addEventListener('mousedown', (e) => {
            if (this.currentZoom > 100) {
                this.isDragging = true;
                this.dragStartX = e.clientX;
                this.dragStartY = e.clientY;
                
                const transform = this.imageElement.style.transform;
                const translateMatch = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
                
                if (translateMatch) {
                    this.imageStartX = parseFloat(translateMatch[1]) || 0;
                    this.imageStartY = parseFloat(translateMatch[2]) || 0;
                } else {
                    this.imageStartX = 0;
                    this.imageStartY = 0;
                }
                
                this.imageElement.classList.add('dragging');
                e.preventDefault();
            }
        });
        
        document.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.dragStartX;
                const deltaY = e.clientY - this.dragStartY;
                this.updateImageTransform(this.imageStartX + deltaX, this.imageStartY + deltaY);
            }
        });
        
        document.addEventListener('mouseup', () => {
            if (this.isDragging) {
                this.isDragging = false;
                this.imageElement.classList.remove('dragging');
            }
        });
    }
    
    setupFeedback() {
        const feedbackButton = document.getElementById('user_feedback');
        const feedbackModal = document.getElementById('feedback_modal');
        const closeButton = document.getElementById('act_feedback_close');
        const cancelButton = document.getElementById('act_feedback_cancel');
        const submitButton = document.getElementById('act_feedback_submit');
        
        feedbackButton.addEventListener('click', () => {
            feedbackModal.style.display = 'flex';
        });
        
        [closeButton, cancelButton].forEach(button => {
            button.addEventListener('click', () => {
                feedbackModal.style.display = 'none';
            });
        });
        
        submitButton.addEventListener('click', () => {
            const types = Array.from(document.querySelectorAll('input[name="fbd_type"]:checked'))
                .map(cb => cb.value);
            const content = document.querySelector('.feedback_content').value;
            
            if (types.length === 0 || !content.trim()) {
                this.showMessage('提示', '請選擇回報類型並填寫描述');
                return;
            }
            
            // 模擬送出回報
            this.showMessage('送出成功', '感謝您的回報，我們會盡快處理');
            feedbackModal.style.display = 'none';
            
            // 清空表單
            document.querySelectorAll('input[name="fbd_type"]').forEach(cb => cb.checked = false);
            document.querySelector('.feedback_content').value = '';
        });
        
        // 點擊背景關閉
        feedbackModal.addEventListener('click', (e) => {
            if (e.target === feedbackModal) {
                feedbackModal.style.display = 'none';
            }
        });
    }
    
    setupDownload() {
        const downloadButton = document.getElementById('act_image_saved');
        downloadButton.addEventListener('click', (e) => {
            e.preventDefault();
            const currentPage = this.pagesData.pages[this.currentPageIndex];
            if (currentPage) {
                // 創建下載連結
                const link = document.createElement('a');
                link.href = currentPage.image_path;
                link.download = currentPage.filename;
                link.click();
                
                this.showMessage('下載', '開始下載當前頁面圖片');
            }
        });
    }
    
    setupPrint() {
        const printButtons = document.querySelectorAll('#act_meta_print, #act_image_print');
        printButtons.forEach(button => {
            button.addEventListener('click', () => {
                // 創建列印視窗
                const printWindow = window.open('', '_blank');
                const currentPage = this.pagesData.pages[this.currentPageIndex];
                
                if (button.id === 'act_meta_print') {
                    // 列印文檔資訊
                    printWindow.document.write(`
                        <html>
                        <head><title>文檔資訊</title></head>
                        <body>
                        <h2>${this.documentData.volume_name}</h2>
                        <table border="1" cellpadding="5">
                            <tr><td>全宗號</td><td>${this.documentData.fonds_number}</td></tr>
                            <tr><td>副全宗號</td><td>${this.documentData.sub_fonds_number}</td></tr>
                            <tr><td>卷號</td><td>${this.documentData.volume_number}</td></tr>
                            <tr><td>卷典藏號</td><td>${this.documentData.volume_collection_number}</td></tr>
                            <tr><td>日期（起）</td><td>${this.documentData.start_date}</td></tr>
                            <tr><td>日期（迄）</td><td>${this.documentData.end_date}</td></tr>
                            <tr><td>關鍵詞</td><td>${this.documentData.keywords}</td></tr>
                            <tr><td>典藏者</td><td>${this.documentData.collector}</td></tr>
                        </table>
                        </body>
                        </html>
                    `);
                } else {
                    // 列印當前圖片
                    printWindow.document.write(`
                        <html>
                        <head><title>頁面圖片</title></head>
                        <body>
                        <img src="${currentPage.image_path}" style="max-width:100%;">
                        </body>
                        </html>
                    `);
                }
                
                printWindow.document.close();
                printWindow.print();
            });
        });
    }
    
    setupCitation() {
        const copyButton = document.getElementById('act_reference_copy');
        copyButton.addEventListener('click', () => {
            const citationText = this.documentData.citation_info;
            navigator.clipboard.writeText(citationText).then(() => {
                this.showMessage('複製成功', '引用資訊已複製到剪貼簿');
            }).catch(() => {
                this.showMessage('複製失敗', '無法複製到剪貼簿，請手動選取文字');
            });
        });
    }
    
    renderUserInfo() {
        document.getElementById('user_info').textContent = 
            `${this.sessionData.user_type} ( ${this.sessionData.ip_address} )`;
        document.getElementById('login_time').textContent = 
            `登入時間：${this.sessionData.login_time}`;
        document.getElementById('user_group').textContent = 
            `所屬群組：${this.sessionData.user_group}`;
    }
    
    renderDocumentInfo() {
        document.getElementById('fonds_number').textContent = this.documentData.fonds_number;
        document.getElementById('sub_fonds_number').textContent = this.documentData.sub_fonds_number;
        document.getElementById('volume_number').textContent = this.documentData.volume_number;
        document.getElementById('volume_collection_number').textContent = this.documentData.volume_collection_number;
        document.getElementById('volume_name').textContent = this.documentData.volume_name;
        document.getElementById('start_date').textContent = this.documentData.start_date;
        document.getElementById('end_date').textContent = this.documentData.end_date;
        document.getElementById('keywords').textContent = this.documentData.keywords;
        document.getElementById('collector').textContent = this.documentData.collector;
        document.getElementById('total_pieces').textContent = this.documentData.total_pieces;
        document.getElementById('meta_reference').textContent = this.documentData.citation_info;
    }
    
    renderPageSelector() {
        this.pageNum.textContent = this.pagesData.total_pages;
        
        // 清空並重新填充頁面選擇器
        this.pageSelect.innerHTML = '';
        this.pagesData.pages.forEach(page => {
            const option = document.createElement('option');
            option.value = page.page_id;
            option.textContent = page.title;
            this.pageSelect.appendChild(option);
        });
        
        // 設定當前頁面
        this.updatePageSelector();
    }
    
    updatePageSelector() {
        const currentPage = this.pagesData.pages[this.currentPageIndex];
        if (currentPage) {
            this.pageSelect.value = currentPage.page_id;
            document.getElementById('image_scan_file').textContent = currentPage.filename;
        }
        
        // 更新翻頁按鈕狀態
        this.leftButton.classList.toggle('disabled', this.currentPageIndex === 0);
        this.rightButton.classList.toggle('disabled', this.currentPageIndex === this.pagesData.pages.length - 1);
    }
    
    async loadCurrentPage() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoading(true);
        
        try {
            const currentPage = this.pagesData.pages[this.currentPageIndex];
            if (!currentPage) {
                throw new Error('頁面不存在');
            }
            
            // 重置圖片狀態
            this.currentZoom = 100;
            this.currentRotation = 0;
            this.zoomSlider.value = 100;
            this.scaleInfo.textContent = 'x 1.0';
            
            // 載入圖片
            await this.loadImage(currentPage.image_path);
            
            // 更新UI
            this.updatePageSelector();
            this.updateImageTransform();
            
        } catch (error) {
            console.error('載入頁面失敗:', error);
            this.showMessage('載入錯誤', '無法載入頁面圖片');
        } finally {
            this.isLoading = false;
            this.showLoading(false);
        }
    }
    
    loadImage(imagePath) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.imageElement.src = imagePath;
                resolve();
            };
            img.onerror = () => reject(new Error('圖片載入失敗'));
            img.src = imagePath;
        });
    }
    
    updateImageTransform(translateX = 0, translateY = 0) {
        const scale = this.currentZoom / 100;
        const rotate = this.currentRotation;
        
        this.imageElement.style.transform = 
            `translate(${translateX}px, ${translateY}px) scale(${scale}) rotate(${rotate}deg)`;
    }
    
    rotateImage(direction) {
        if (direction === 'left') {
            this.currentRotation -= 90;
        } else {
            this.currentRotation += 90;
        }
        
        // 保持在 0-360 度範圍內
        this.currentRotation = ((this.currentRotation % 360) + 360) % 360;
        
        this.updateImageTransform();
    }
    
    changeZoom(delta) {
        const newZoom = Math.max(70, Math.min(1000, this.currentZoom + delta));
        if (newZoom !== this.currentZoom) {
            this.currentZoom = newZoom;
            this.zoomSlider.value = newZoom;
            this.scaleInfo.textContent = `x ${(newZoom / 100).toFixed(1)}`;
            this.updateImageTransform();
        }
    }
    
    zoomIn() {
        this.changeZoom(10);
    }
    
    zoomOut() {
        this.changeZoom(-10);
    }
    
    previousPage() {
        if (this.currentPageIndex > 0) {
            this.currentPageIndex--;
            this.loadCurrentPage();
        }
    }
    
    nextPage() {
        if (this.currentPageIndex < this.pagesData.pages.length - 1) {
            this.currentPageIndex++;
            this.loadCurrentPage();
        }
    }
    
    showLoading(show) {
        this.loadingOverlay.classList.toggle('hidden', !show);
    }
    
    showMessage(title, message) {
        const messageArea = document.getElementById('system_message');
        const titleElement = messageArea.querySelector('.msg_title');
        const infoElement = messageArea.querySelector('.msg_info');
        
        titleElement.textContent = title;
        infoElement.textContent = message;
        messageArea.style.display = 'flex';
        
        // 3秒後自動關閉
        setTimeout(() => {
            messageArea.style.display = 'none';
        }, 3000);
    }
}

// 隱藏系統訊息的全域函數
function hideSystemMessage() {
    document.getElementById('system_message').style.display = 'none';
}

// 當頁面載入完成時初始化電子書瀏覽器
document.addEventListener('DOMContentLoaded', () => {
    new EbookViewer();
});
