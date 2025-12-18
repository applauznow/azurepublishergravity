import { GoogleGenerativeAI } from "@google/generative-ai";

// --- 1. Configuration & Data ---

/**
 * MANUAL CONFIGURATION FOR STATIC DEPLOYMENTS
 * 
 * Instructions for Vercel/GitHub Pages:
 * 1. You can paste your API Key directly into `API_KEY` below (easiest method).
 * 2. OR leave it blank, deploy the site, and then Hold SHIFT + Click 'Admin Login' in the footer.
 *    This will ask for the key and save it to your browser's storage securely.
 */
const MANUAL_ENV = {
    API_KEY: "",        // Paste key here if environment vars fail
    ADMIN_PASSWORD: ""  // Optional manual admin password
};

const CONFIG = {
    // Priority Chain: 
    // 1. Manual Hardcode (Top of file)
    // 2. LocalStorage (Saved via Admin Dashboard hidden feature)
    // 3. process.env (Standard Environment Variables)
    // 4. Fallback defaults

    // get apiKey() {
    //     if (MANUAL_ENV.API_KEY) return MANUAL_ENV.API_KEY;
    //      if (typeof localStorage !== 'undefined' && localStorage.getItem('azure_api_key')) return localStorage.getItem('azure_api_key');
    //      if (typeof process !== 'undefined' && process.env && process.env.API_KEY) return process.env.API_KEY;
    //      return null; 
    //  },

    get apiKey() {
        if (MANUAL_ENV.API_KEY) return MANUAL_ENV.API_KEY;
        if (typeof localStorage !== 'undefined' && localStorage.getItem('azure_api_key')) return localStorage.getItem('azure_api_key');

        // Try multiple env sources that Vite might replace
        try {
            const v1 = process.env.GEMINI_API_KEY;
            const v2 = process.env.API_KEY;
            const v3 = import.meta.env ? import.meta.env.VITE_GEMINI_API_KEY : null;

            const key = (v1 && v1 !== 'undefined') ? v1 : ((v2 && v2 !== 'undefined') ? v2 : v3);
            if (key && key !== 'null') return key;
        } catch (e) { }

        return null;
    },

    get adminPassword() {
        if (MANUAL_ENV.ADMIN_PASSWORD) return MANUAL_ENV.ADMIN_PASSWORD;
        if (typeof process !== 'undefined' && process.env && process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
        return "admin123";
    }
};

// This default config can be overwritten by LocalStorage (Admin changes)
const DEFAULT_GENRE_CONFIG = {
    ya_lit: {
        label: "Young Adult (YA) & Literary Fiction",
        basePrice: 50.00,
        fields: [
            { id: "sub_niche", label: "Sub-Niche", type: "select", options: ["Coming-of-Age", "Contemporary YA", "YA Romance", "Dystopian YA", "YA Fantasy", "Literary Family Drama", "Social Issues Fiction", "Mental Health Journey", "Slice of Life", "Other"] },
            { id: "romance_type", label: "Romance Type", type: "select", options: ["Clean (PG)", "Intermediate (Fade to Black)", "Explicit (Steamy)", "Not Applicable"] },
            { id: "themes", label: "Key Themes", type: "textarea", placeholder: "e.g., Mental health, friendship, resilience..." },
            { id: "tone", label: "Preferred Tone", type: "select", options: ["Lighthearted", "Dark", "Humorous", "Gritty", "Emotional", "Witty", "Hopeful", "Cynical"] }
        ]
    },
    horror_thriller: {
        label: "Horror, Mystery, Thriller & Suspense",
        basePrice: 60.00,
        fields: [
            { id: "sub_niche", label: "Sub-Niche", type: "select", options: ["Psychological Thriller", "Supernatural Horror", "Crime Thriller", "Cozy Mystery", "Slasher", "Domestic Thriller", "Gothic Horror", "Techno-Thriller"] },
            { id: "violence", label: "Violence Level", type: "select", options: ["No Violence", "Mild Conflict", "Moderate Violence", "Graphic/Intense Violence"] },
            { id: "fear_factor", label: "Type of Fear/Tension", type: "textarea", placeholder: "e.g., Psychological dread, jump scares, paranormal threat..." },
            { id: "villain", label: "Villain/Monster Details", type: "textarea", placeholder: "Describe the antagonist or threat..." }
        ]
    },
    scifi: {
        label: "Science Fiction (Sci-Fi)",
        basePrice: 65.00,
        fields: [
            { id: "sub_niche", label: "Sub-Niche", type: "select", options: ["Dystopian", "Post-Apocalyptic", "Space Opera", "Cyberpunk", "Time Travel", "Alien Invasion", "Military Sci-Fi", "Hard Sci-Fi"] },
            { id: "tech_level", label: "Technology Featured", type: "textarea", placeholder: "e.g., AI, Space travel, Nanotech..." },
            { id: "realism", label: "Science Realism", type: "select", options: ["Hard Sci-Fi (Realistic)", "Soft Sci-Fi (Imaginative)", "Mix"] },
            { id: "aliens", label: "Alien Lifeforms?", type: "select", options: ["Yes", "No", "Maybe"] }
        ]
    },
    fantasy: {
        label: "Fantasy & Adventure",
        basePrice: 70.00,
        fields: [
            { id: "sub_niche", label: "Sub-Niche", type: "select", options: ["Epic Fantasy", "Urban Fantasy", "Dark Fantasy", "Sword and Sorcery", "Portal Fantasy", "Mythic Fantasy", "Steampunk"] },
            { id: "magic_system", label: "Magic System Details", type: "textarea", placeholder: "How does magic work in this world?" },
            { id: "races", label: "Creatures/Races", type: "textarea", placeholder: "e.g., Elves, Dragons, Shapeshifters..." },
            { id: "conflict", label: "Core Conflict", type: "select", options: ["Good vs Evil", "Political Power Struggle", "Personal Redemption", "Quest"] }
        ]
    },
    romance_historical: {
        label: "Romance & Historical",
        basePrice: 55.00,
        fields: [
            { id: "sub_niche", label: "Sub-Niche", type: "select", options: ["Contemporary Romance", "Enemies to Lovers", "Historical (Regency)", "Historical (WWII)", "Romantic Comedy", "Dark Romance", "Small Town"] },
            { id: "time_period", label: "Time Period", type: "text", placeholder: "e.g., 1800s London, 1920s New York, Modern Day..." },
            { id: "heat_level", label: "Heat Level", type: "select", options: ["Sweet/Clean", "Slow Burn", "Steamy", "High Heat"] },
            { id: "hea", label: "Happily Ever After (HEA)?", type: "select", options: ["Yes - HEA", "Happy for Now", "Tragic/Bittersweet"] }
        ]
    },
    poetry: {
        label: "Poetry",
        basePrice: 40.00,
        fields: [
            { id: "style", label: "Poetic Style", type: "select", options: ["Free Verse", "Formal Poetry", "Long Poem", "Haiku", "Narrative", "Slam/Spoken Word", "Limerick", "Experimental"] },
            { id: "themes", label: "Central Themes", type: "textarea", placeholder: "e.g., Nature, Love, Loss, Social Justice..." },
            { id: "structure", label: "Structure Preference", type: "select", options: ["Rhyming", "Non-rhyming", "Specific Meter", "Visual/Concrete"] },
            { id: "collection_size", label: "Collection Size", type: "select", options: ["Single Poem", "Chapbook (10-20 poems)", "Full Collection (40+ poems)"] }
        ]
    }
};

// Common fields that appear for everyone
const COMMON_FIELDS = [
    { id: "book_title", label: "Book Title (Working)", type: "text" },
    { id: "author_name", label: "Author Name", type: "text" },
    { id: "series", label: "Is this part of a series?", type: "select", options: ["Standalone", "Series Starter", "Series Sequel"] },
    { id: "pov", label: "Point of View", type: "select", options: ["First Person", "Third Person Limited", "Third Person Omniscient", "Dual POV"] }
];

let currentConfig = {};

// Load config from LocalStorage or use Default
function loadConfig() {
    const saved = localStorage.getItem('azure_genre_config');
    if (saved) {
        currentConfig = JSON.parse(saved);
    } else {
        currentConfig = JSON.parse(JSON.stringify(DEFAULT_GENRE_CONFIG)); // Deep copy
    }
}

function saveConfig() {
    localStorage.setItem('azure_genre_config', JSON.stringify(currentConfig));
}

// --- Main Init ---

document.addEventListener('DOMContentLoaded', () => {

    loadConfig();

    // Footer Copyright
    document.getElementById('year').textContent = new Date().getFullYear();

    // Mobile Nav
    setupMobileNav();

    // FAQ
    setupAccordion();

    // Standard Contact Form
    setupContactForm();

    // Order Outline Form Logic
    setupOrderForm();

    // Admin Dashboard
    setupAdminDashboard();

    // AI Assistant
    initAssistant();
});

// --- Order Form Logic ---

function setupOrderForm() {
    const genreSelect = document.getElementById('order-genre-select');
    const dynamicContainer = document.getElementById('dynamic-form-fields');
    const priceDisplay = document.getElementById('dynamic-price');
    const orderForm = document.getElementById('orderOutlineForm');

    function renderForm(genreKey) {
        dynamicContainer.innerHTML = ''; // Clear previous
        const genreData = currentConfig[genreKey];

        if (!genreData) return;

        // Update Price
        priceDisplay.textContent = `$${parseFloat(genreData.basePrice).toFixed(2)}`;

        // Render Common Fields Fieldset
        const commonSet = document.createElement('fieldset');
        commonSet.classList.add('form-fieldset');
        commonSet.innerHTML = `<legend>Book Details</legend>`;

        COMMON_FIELDS.forEach(field => {
            commonSet.appendChild(createFieldElement(field));
        });
        dynamicContainer.appendChild(commonSet);

        // Render Genre Specific Fields
        if (genreData.fields && genreData.fields.length > 0) {
            const specificSet = document.createElement('fieldset');
            specificSet.classList.add('form-fieldset');
            specificSet.innerHTML = `<legend>${genreData.label} Details</legend>`;

            genreData.fields.forEach(field => {
                specificSet.appendChild(createFieldElement(field));
            });
            dynamicContainer.appendChild(specificSet);
        }
    }

    function createFieldElement(field) {
        const wrapper = document.createElement('div');
        wrapper.classList.add('form-group');

        const label = document.createElement('label');
        label.textContent = field.label;
        label.setAttribute('for', field.id);
        wrapper.appendChild(label);

        let input;
        if (field.type === 'select') {
            input = document.createElement('select');
            input.id = field.id;
            input.name = field.id;
            field.options.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt;
                option.textContent = opt;
                input.appendChild(option);
            });
        } else if (field.type === 'textarea') {
            input = document.createElement('textarea');
            input.id = field.id;
            input.name = field.id;
            input.rows = 3;
            input.placeholder = field.placeholder || '';
        } else {
            input = document.createElement('input');
            input.type = 'text';
            input.id = field.id;
            input.name = field.id;
            input.placeholder = field.placeholder || '';
        }
        wrapper.appendChild(input);
        return wrapper;
    }

    // Initial Render
    if (genreSelect) {
        renderForm(genreSelect.value);

        // Event Listener
        genreSelect.addEventListener('change', (e) => {
            renderForm(e.target.value);
        });
    }

    // Form Submit
    if (orderForm) {
        orderForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = orderForm.querySelector('button[type="submit"]');
            const origText = btn.textContent;

            // Collect Form Data
            const formData = new FormData(orderForm);
            const details = {};
            formData.forEach((value, key) => {
                details[key] = value;
            });
            details.genre = genreSelect.options[genreSelect.selectedIndex].text;

            btn.textContent = 'Generating Outline...';
            btn.disabled = true;

            try {
                const outline = await generateAIOutline(details);
                displayGeneratedOutline(outline);

                alert('Outline generated successfully! Scroll down to view it.');
                // orderForm.reset(); // Don't reset yet so user can see what they put in
            } catch (err) {
                console.error("Outline Generation Error:", err);
                alert('Failed to generate outline. Please check your API key and try again.');
            } finally {
                btn.textContent = origText;
                btn.disabled = false;
            }
        });
    }

    // Export functions globally
    window.refreshOrderForm = () => {
        if (genreSelect) renderForm(genreSelect.value);
    };

    async function generateAIOutline(details) {
        const apiKey = CONFIG.apiKey;
        if (!apiKey) throw new Error("API Key missing");

        const genAI = new GoogleGenerativeAI(apiKey.trim());
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

        const prompt = `You are an expert book editor at Azure Publisher. 
        Generate a comprehensive, professional book outline based on the following details:
        ${JSON.stringify(details, null, 2)}
        
        The outline should include:
        1. Working Title & Premise
        2. Character Sketches (Protagonist, Antagonist)
        3. A 3-Act Structure Breakdown (Chapters 1-20)
        4. Key Themes & Tone Analysis
        5. Market Positioning advice
        
        Format the response in clear Markdown.`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    }

    function displayGeneratedOutline(markdown) {
        let displayArea = document.getElementById('outline-result-container');
        if (!displayArea) {
            displayArea = document.createElement('div');
            displayArea.id = 'outline-result-container';
            displayArea.className = 'container outline-result section-padding';
            const section = document.getElementById('order');
            section.after(displayArea);
        }

        // Convert simple markdown to HTML (rudimentary for now)
        const html = markdown
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            .replace(/\*(.*)\*/gim, '<em>$1</em>')
            .replace(/\n$/gim, '<br />')
            .replace(/- (.*$)/gim, '<li>$1</li>');

        displayArea.innerHTML = `
            <div class="card outline-card animate-fade-in">
                <div class="card-header">
                    <h2>Your Custom Book Outline</h2>
                    <button class="btn btn-secondary btn-sm" onclick="window.print()">Print / Save PDF</button>
                </div>
                <div class="outline-content">
                    ${html}
                </div>
            </div>
        `;
        displayArea.scrollIntoView({ behavior: 'smooth' });
    }
}

// --- Admin Dashboard Logic ---

function setupAdminDashboard() {
    const adminLink = document.getElementById('admin-login-link');
    const dashboard = document.getElementById('admin-dashboard');
    const closeBtn = document.getElementById('close-admin');
    const genreSelect = document.getElementById('admin-genre-select');
    const formArea = document.getElementById('admin-form-area');
    const saveBtn = document.getElementById('save-config-btn');
    const resetBtn = document.getElementById('reset-config-btn');

    if (adminLink) {
        adminLink.addEventListener('click', (e) => {
            e.preventDefault();

            // --- HIDDEN FEATURE: SHIFT+CLICK TO SET API KEY ---
            if (e.shiftKey) {
                const newKey = prompt("Setup: Enter Gemini API Key (saved securely to your browser):");
                if (newKey) {
                    localStorage.setItem('azure_api_key', newKey);
                    alert("API Key saved! The Voice Assistant should now work.");
                    location.reload();
                }
                return;
            }

            const pass = prompt("Enter Admin Password:");
            if (pass === CONFIG.adminPassword) {
                dashboard.classList.remove('hidden');
                renderAdminForm(genreSelect.value);
            } else if (pass !== null) {
                alert("Incorrect password.");
            }
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            dashboard.classList.add('hidden');
        });
    }

    if (genreSelect) {
        genreSelect.addEventListener('change', (e) => {
            renderAdminForm(e.target.value);
        });
    }

    function renderAdminForm(genreKey) {
        formArea.innerHTML = '';
        const data = currentConfig[genreKey];
        if (!data) return;

        // Base Price Input
        const priceGroup = document.createElement('div');
        priceGroup.classList.add('admin-row');
        priceGroup.innerHTML = `
            <label>Base Deposit Price ($)</label>
            <input type="number" id="admin-price" value="${data.basePrice}" step="0.01">
        `;
        formArea.appendChild(priceGroup);

        // Edit Dropdowns
        if (data.fields) {
            data.fields.forEach((field, index) => {
                if (field.type === 'select') {
                    const row = document.createElement('div');
                    row.classList.add('admin-row');
                    row.innerHTML = `
                        <label>Options for "${field.label}" (comma separated)</label>
                        <textarea data-field-index="${index}" rows="2">${field.options.join(', ')}</textarea>
                    `;
                    formArea.appendChild(row);
                }
            });
        }
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const genreKey = genreSelect.value;
            const data = currentConfig[genreKey];

            // Save Price
            const newPrice = parseFloat(document.getElementById('admin-price').value);
            if (!isNaN(newPrice)) {
                data.basePrice = newPrice;
            }

            // Save Options
            const textareas = formArea.querySelectorAll('textarea');
            textareas.forEach(txt => {
                const idx = txt.getAttribute('data-field-index');
                if (idx !== null) {
                    const newOptions = txt.value.split(',').map(s => s.trim()).filter(s => s.length > 0);
                    data.fields[idx].options = newOptions;
                }
            });

            saveConfig();
            alert('Configuration saved!');
            window.refreshOrderForm(); // Update main UI
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (confirm("Reset all configurations to default?")) {
                localStorage.removeItem('azure_genre_config');
                loadConfig();
                renderAdminForm(genreSelect.value);
                window.refreshOrderForm();
            }
        });
    }
}

// --- Helper Functions ---

function setupMobileNav() {
    const mobileToggle = document.getElementById('mobile-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = navMenu.querySelectorAll('a');

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
            mobileToggle.setAttribute('aria-expanded', !isExpanded);
            mobileToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileToggle.classList.remove('active');
                navMenu.classList.remove('active');
                mobileToggle.setAttribute('aria-expanded', 'false');
            });
        });
    }
}

function setupAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question');
        questionBtn.addEventListener('click', () => {
            faqItems.forEach(otherItem => {
                if (otherItem !== item) otherItem.classList.remove('active');
            });
            item.classList.toggle('active');
        });
    });
}

function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            if (!name || !email) {
                alert('Please fill in required fields.');
                return;
            }
            const btn = contactForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;
            btn.textContent = 'Sending...';
            btn.disabled = true;
            setTimeout(() => {
                alert(`Thank you, ${name}! Inquiry received.`);
                contactForm.reset();
                btn.textContent = originalText;
                btn.disabled = false;
            }, 1500);
        });
    }
}

// --- AI Assistant ---

function initAssistant() {
    const toggleBtn = document.getElementById('assistant-toggle');
    const chatWindow = document.getElementById('chat-window');
    const closeBtn = document.getElementById('close-chat');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const micBtn = document.getElementById('mic-btn');
    const messagesContainer = document.getElementById('chat-messages');
    const muteToggle = document.getElementById('mute-toggle');
    const voiceStatus = document.getElementById('voice-status');

    let isMuted = false;
    let isProcessing = false;
    let chatSession = null;
    let ai;

    // --- GENAI INITIALIZATION CHECK ---
    const apiKey = CONFIG.apiKey;
    const keyInfo = apiKey ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)} (Length: ${apiKey.length})` : "MISSING";
    console.log("AI Assistant: API Key Status:", keyInfo);

    if (!apiKey) {
        console.warn("AI Assistant: No API Key found.");
        appendMessage('bot', "System Alert: API Key is missing. I cannot process requests until configured.");
        appendMessage('bot', "👉 TIP: Hold SHIFT and click 'Admin Login' in the footer to set your API key manually.");
    } else {
        try {
            const trimmedKey = apiKey.trim();
            // GoogleGenerativeAI from official SDK
            ai = new GoogleGenerativeAI(trimmedKey);

            console.log("AI Assistant: GoogleGenerativeAI instance created.");
            // Test if it's usable
            const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
            if (model) {
                console.log("AI Assistant: GoogleGenerativeAI initialized successfully.");
            }
        } catch (e) {
            console.error("AI Assistant: Init Failed:", e);
            appendMessage('bot', "System Error: Failed to initialize AI. Please check console.");
        }
    }

    const tools = [
        {
            functionDeclarations: [
                {
                    name: "fill_contact_form",
                    description: "Fills out 'Start Your Project' contact form.",
                    parameters: {
                        type: "OBJECT",
                        properties: {
                            // Note: GoogleGenerativeAI from @google/generative-ai doesn't use the same Type enum
                            // We use plain strings or specific objects as per its docs
                            name: { type: "STRING" },
                            email: { type: "STRING" },
                            genre: { type: "STRING" },
                            message: { type: "STRING" }
                        },
                        required: ["name"]
                    }
                }
            ]
        }
    ];

    function startNewChat() {
        if (!ai) return;
        chatSession = ai.getGenerativeModel({
            model: "gemini-flash-latest",
            systemInstruction: `You are the AI assistant for Azure Publisher.
                Services: Editing, Design, Marketing, and now Book Outlines.
                
                NEW FEATURE: We have an 'Order Outline' section where authors can order genre-specific outlines.
                Available genres: YA/Lit, Horror/Thriller, Sci-Fi, Fantasy, Romance, Poetry.
                
                You can guide users to the 'Start Project' form for general inquiries or the 'Order Outline' section for specific outlines.`,
            tools: tools
        }).startChat();
    }

    if (ai) startNewChat();

    // Browser Speech
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const synth = window.speechSynthesis;
    let recognition = null;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;

        recognition.onstart = () => {
            micBtn.classList.add('active');
            voiceStatus.classList.remove('hidden');
            voiceStatus.textContent = "Listening...";
        };
        recognition.onend = () => {
            micBtn.classList.remove('active');
            voiceStatus.classList.add('hidden');
        };
        recognition.onresult = (e) => handleUserInteraction(e.results[0][0].transcript);
        recognition.onerror = (e) => {
            micBtn.classList.remove('active');
            voiceStatus.classList.add('hidden');
            if (e.error === 'not-allowed') alert("Microphone blocked. Please check browser permissions.");
        };
    } else {
        micBtn.style.display = 'none';
    }

    // Event Handlers
    toggleBtn.addEventListener('click', () => {
        chatWindow.classList.toggle('hidden');
        if (!chatWindow.classList.contains('hidden')) chatInput.focus();
    });

    closeBtn.addEventListener('click', () => chatWindow.classList.add('hidden'));

    const submitMessage = () => {
        const text = chatInput.value.trim();
        if (text && !isProcessing) {
            handleUserInteraction(text);
            chatInput.value = '';
        }
    };

    sendBtn.addEventListener('click', submitMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitMessage();
    });

    micBtn.addEventListener('click', () => {
        if (!recognition) return alert("No voice support in this browser.");
        if (synth) synth.cancel();
        try { recognition.start(); } catch (e) { recognition.stop(); }
    });

    muteToggle.addEventListener('click', () => {
        isMuted = !isMuted;
        muteToggle.textContent = isMuted ? '🔇' : '🔊';
        if (isMuted && synth) synth.cancel();
    });

    async function handleUserInteraction(text) {
        if (isProcessing) return;

        // --- API KEY CHECK ---
        if (!ai || !CONFIG.apiKey) {
            appendMessage('user', text);
            setTimeout(() => {
                appendMessage('bot', "Connection Error: API Key missing. Please set it using Shift+Admin Login.");
            }, 500);
            return;
        }

        isProcessing = true;
        appendMessage('user', text);
        const loadingId = appendLoading();

        try {
            if (!chatSession) startNewChat();

            let result = await chatSession.sendMessage(text);
            let response = result.response;
            let functionCalls = response.functionCalls();

            while (functionCalls && functionCalls.length > 0) {
                const toolResponses = [];
                for (const call of functionCalls) {
                    if (call.name === 'fill_contact_form') {
                        executeFillForm(call.args);
                        toolResponses.push({
                            functionResponse: { name: call.name, response: { result: "Success" } }
                        });
                    }
                }
                // Correct format for tool responses in @google/generative-ai/v1beta
                result = await chatSession.sendMessage(toolResponses);
                response = result.response;
                functionCalls = response.functionCalls();
            }

            removeLoading(loadingId);
            const responseText = response.text();
            if (responseText) {
                appendMessage('bot', responseText);
                speakResponse(responseText);
            }
        } catch (e) {
            console.error("Interaction Error:", e);
            removeLoading(loadingId);
            // Provide a more helpful error message
            appendMessage('bot', "Connection Error: I couldn't reach the AI service. Please check your API Key.");
        }
        isProcessing = false;
    }

    // Helper: Fill Form
    function executeFillForm(args) {
        const formSection = document.getElementById('contact');
        if (formSection) formSection.scrollIntoView({ behavior: 'smooth' });

        const highlight = (el) => {
            if (el) {
                el.classList.add('highlight-update');
                setTimeout(() => el.classList.remove('highlight-update'), 1500);
            }
        };

        if (args.name) {
            const el = document.getElementById('name');
            if (el) { el.value = args.name; highlight(el); }
        }
        if (args.email) {
            const el = document.getElementById('email');
            if (el) { el.value = args.email; highlight(el); }
        }
        if (args.message) {
            const el = document.getElementById('message');
            if (el) { el.value = args.message; highlight(el); }
        }
    }

    function appendMessage(sender, text) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message', sender === 'user' ? 'user-message' : 'bot-message');
        msgDiv.textContent = text;
        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function appendLoading() {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.id = id;
        msgDiv.classList.add('message', 'bot-message');
        msgDiv.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        return id;
    }

    function removeLoading(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    let assistantVoice = null;

    // Load voices and cache the best one
    function loadAssistantVoice() {
        if (!synth) return;
        const voices = synth.getVoices();
        if (voices.length === 0) return;

        // Selection Priority:
        // 1. Google US English (Remote/Neural-like)
        // 2. Any Google English Voice (Remote)
        // 3. High-quality female names
        // 4. Default US English
        assistantVoice = voices.find(v => v.name === 'Google US English') ||
            voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) ||
            voices.find(v => v.name.includes('Samantha') || v.name.includes('Ava')) ||
            voices.find(v => v.lang.startsWith('en-US')) ||
            voices[0];

        if (assistantVoice) {
            console.log("AI Assistant: Voice Optimized to:", assistantVoice.name,
                assistantVoice.localService ? "(Local)" : "(Remote High-Quality)");
        }
    }

    if (synth) {
        if (synth.onvoiceschanged !== undefined) {
            synth.onvoiceschanged = loadAssistantVoice;
        }
        loadAssistantVoice();
    }

    function speakResponse(text) {
        if (!synth || isMuted) return;
        synth.cancel();

        // Clean Markdown formatting
        const cleanText = text
            .replace(/(\*\*|__)(.*?)\1/g, '$2')
            .replace(/(\*|_)(.*?)\1/g, '$2')
            .replace(/#{1,6}\s?(.*)/g, '$1')
            .replace(/\[(.*?)\]\(.*?\)/g, '$1')
            .replace(/`{1,3}[^`]*`{1,3}/g, '')
            .replace(/[#*`_~]/g, '')
            .trim();

        const utterance = new SpeechSynthesisUtterance(cleanText);

        if (!assistantVoice) loadAssistantVoice(); // Final check
        if (assistantVoice) utterance.voice = assistantVoice;

        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        synth.speak(utterance);
    }
}