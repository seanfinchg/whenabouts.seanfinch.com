# Whenabouts

Paste a multi-city itinerary and see one timeline lane per time zone, with "it's 3 am at home"
warnings, the best times to call home each day and a simple jet-lag plan. It runs entirely in the
browser on the `Intl` API: no backend and no time-zone library. Trips are kept in `localStorage`
and shared by URL.

```
SFO Mon 7:00 → JFK Mon 15:30
JFK Wed 19:00 → LHR Thu 7:10
```

Run it: `mise exec -- pnpm install && mise exec -- pnpm dev`. Tests: `mise exec -- pnpm test`.

### Technologies used:

![](https://img.shields.io/badge/JavaScript-323330?style=for-the-badge&logo=javascript&logoColor=F7DF1E)
![](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)

---

### Deployment:

[![Netlify Status](https://api.netlify.com/api/v1/badges/f2964b9e-b9d4-4df0-a8bf-ac851001ebb2/deploy-status)](https://app.netlify.com/sites/seanfinch/deploys)
