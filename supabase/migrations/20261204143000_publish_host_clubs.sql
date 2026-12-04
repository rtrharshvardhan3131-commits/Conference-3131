-- Publish the four host clubs for The SOVEREIGN Summit.

update public.event_settings
set host_club = 'Rotaract Club of Aundh Smartcity; Rotaract Club of Nigdi-Pune; Rotaract Club of Bavdhan Pioneers; Rotaract Club of DIMBHA Institute'
where id = 1;

update public.site_pages
set body = replace(
  body,
  'The host club will be named when it is announced. Until then, the district leadership remains responsible for the conference.',
  'The Summit is hosted by the Rotaract Clubs of Aundh Smartcity, Nigdi-Pune, Bavdhan Pioneers, and DIMBHA Institute, with district leadership remaining responsible for the conference.'
)
where slug = 'about'
  and body like '%The host club will be named when it is announced.%';

update public.site_pages
set body = replace(
  body,
  'The host club will be named when it is announced.',
  'The Summit is hosted by the Rotaract Clubs of Aundh Smartcity, Nigdi-Pune, Bavdhan Pioneers, and DIMBHA Institute.'
)
where slug = 'home_intro'
  and body like '%The host club will be named when it is announced.%';
