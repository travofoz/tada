# TODO - Future Optimizations

## Font Loading Performance
- [ ] **Optimize theme font loading**: Currently all fonts from themes.js are loaded at once. Should implement dynamic font loading only when themes that use them are activated
- [ ] **Lazy load theme CSS**: Only load theme CSS files when themes are selected
- [ ] **Font display optimization**: Add `font-display: swap` for better loading performance

## Features to Add Later
- [ ] **Nested todos**: Implement full nested todo functionality  
- [ ] **Rich content editor**: Add rich text editing for todo descriptions
- [ ] **Dependencies**: Implement todo dependencies system
- [ ] **Projects**: Add project management
- [ ] **Categories**: Add categorization system
- [ ] **Mobile optimization**: Further mobile UX improvements
- [ ] **PWA**: Convert to Progressive Web App
- [ ] **Offline support**: Add offline functionality with sync

## Security & Performance
- [ ] **Rate limiting**: Add rate limiting to auth endpoints
- [ ] **Input validation**: Add more comprehensive input validation
- [ ] **Database indexing**: Review and optimize database indexes
- [ ] **Caching**: Implement appropriate caching strategies