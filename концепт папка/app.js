import { Sidebar } from './modules/sidebar.js';
import { Stages } from './modules/stages.js';
import { Deals } from './modules/deals.js';
import { Chat } from './modules/chat.js';
import { InfoPanel } from './modules/info-panel.js';

// Global APP object to maintain some compatibility if needed, but mainly for orchestration
const APP = {
    activeDealId: 1,
    activeStageId: 'neg',
    activeMenuId: 'crm',

    init() {
        this.renderSidebar();
        this.renderStages();
        this.renderDeals();
        this.loadDeal(this.activeDealId);
        this.setupEventListeners();

        // Initialize external modules
        if (typeof Resizer !== 'undefined') Resizer.init();
        if (window.lucide) window.lucide.createIcons();

        // Expose for global access if necessary (e.g. for inline onclicks in HTML that we haven't fully removed yet)
        // Although we tried to remove them in modules, some might still exist in static HTML
        window.APP = this;
    },

    setupEventListeners() {
        const input = document.getElementById('chat-input');
        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }

        // Global listeners for Chat module actions that might need to trigger APP methods
        // (Chat module handles its own internal listeners for context/filter)

        // Filter reset button in HTML (if any static one remains)
        // We moved dynamic rendering to modules, but static HTML structure in index.html still has some buttons?
        // Actually index.html has static structure for Chat Area.
        // Let's attach listeners to static elements here.

        const resetFilterBtn = document.querySelector('#filter-banner button');
        if (resetFilterBtn) {
            resetFilterBtn.addEventListener('click', () => this.resetFilter());
        }

        const clearContextBtn = document.querySelector('#sticky-context button');
        if (clearContextBtn) {
            clearContextBtn.addEventListener('click', () => this.clearContext());
        }

        const sendBtn = document.querySelector('#chat-input + button'); // Send button
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendMessage());
        }
    },

    // --- SIDEBAR ---
    renderSidebar() {
        Sidebar.render(this.activeMenuId, (menuId, element) => {
            this.switchMenu(menuId, element);
        });
    },

    switchMenu(menuId, element) {
        this.activeMenuId = menuId;
        Sidebar.updateActiveItem(element);
        console.log('Menu:', menuId);
    },

    // --- STAGES ---
    renderStages() {
        Stages.render(DB.stages, DB.deals, this.activeStageId, (stageId) => {
            this.setStage(stageId);
        });
    },

    setStage(stageId) {
        this.activeStageId = stageId;
        this.renderStages();
        this.renderDeals();
    },

    // --- DEALS ---
    renderDeals() {
        Deals.render(DB.deals, this.activeStageId, this.activeDealId, (dealId) => {
            this.loadDeal(dealId);
        });
    },

    loadDeal(id) {
        this.activeDealId = id;
        const deal = DB.deals.find(d => d.id === id);
        if (!deal) return;

        this.renderDeals();

        // Update Header Info (Static HTML)
        const titleEl = document.querySelector('.deal-titles h1'); // Adjusted selector based on HTML
        if (titleEl) titleEl.innerText = deal.title;

        const companyEl = document.querySelector('.meta-company');
        if (companyEl) companyEl.innerHTML = `<i class="fa-regular fa-building"></i> ${deal.company}`;

        const statusBadge = document.querySelector('.status-badge');
        if (statusBadge) {
            // Just a simple update, can be more complex
            statusBadge.innerHTML = `<div class="status-dot" style="width: 6px; height: 6px; background: #166534; border-radius: 50%;"></div> Активна`;
        }

        Chat.renderQuickTasks(DB.tasks, id);
        Chat.renderMessages(DB.messages, DB.tasks, id);
        InfoPanel.render(deal, DB.stages, (dealId, newStageId) => {
            this.changeStage(dealId, newStageId);
        });

        if (window.lucide) window.lucide.createIcons();
    },

    // --- CHAT ---
    sendMessage() {
        const newMessage = Chat.sendMessage(DB.messages, this.activeDealId);
        if (newMessage) {
            DB.messages.push(newMessage);
            Chat.renderMessages(DB.messages, DB.tasks, this.activeDealId);
        }
    },

    resetFilter() {
        Chat.resetFilter();
    },

    clearContext() {
        Chat.clearContext();
    },

    // --- INFO PANEL ---
    changeStage(dealId, newStageId) {
        const deal = DB.deals.find(d => d.id === dealId);
        if (deal) {
            deal.stage = newStageId;
            this.activeStageId = newStageId;
            this.renderStages();
            this.renderDeals();
            // InfoPanel.render(deal, DB.stages, ...); // Re-render info panel if needed to update select state
        }
    }
};

// Start the app
document.addEventListener('DOMContentLoaded', () => APP.init());