// Reserved, inactive OAuth destination. Never read, store or exchange credentials.
// Remove query and fragment locally before loading any other resource.
if (location.search || location.hash) history.replaceState(null, '', location.pathname);
