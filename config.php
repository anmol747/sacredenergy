<?php
/**
 * Sacred Energy: form settings.  Edit this file on the server; never put passwords in HTML or JS.
 *
 * The enquiry form and the newsletter box send an email to TO_EMAIL using the server's mail() function.
 * Hostinger shared hosting supports this when FROM_EMAIL is a mailbox on your own domain.
 * If you prefer SMTP or a form service, replace send_mail() in enquiry.php (see README.md).
 */
return [
    'ENABLED'    => true,                       // set to false to switch the forms off (visitors then see "not connected")
    'TO_EMAIL'   => 'life@sacredenergy.in',     // where enquiries are delivered
    'FROM_EMAIL' => 'no-reply@sacredenergy.in', // must be an address on your own domain
    'FROM_NAME'  => 'Sacred Energy Website',
    'ALLOWED_HOSTS' => [],                      // optional: extra hostnames that may post the form, e.g. ['my-temp-site.hostingersite.com']
    'RATE_LIMIT_PER_HOUR' => 6,                 // enquiries per visitor per hour
];
