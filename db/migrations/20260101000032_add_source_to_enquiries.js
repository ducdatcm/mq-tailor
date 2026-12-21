/**
 * Where an enquiry came from, so Admin > Enquiries can show which channel
 * (Google Maps listing, Instagram, Facebook, Google search...) brings real
 * customers. Filled by the form from the first page of the visit; older
 * enquiries keep NULL.
 *   source         readable channel name, e.g. "Google Maps listing"
 *   source_detail  the raw tags behind it (UTM tags or referring site)
 *   landing_page   the first page of the visit on this site
 */
exports.up = function (knex) {
  return knex.schema.alterTable('enquiries', (t) => {
    t.string('source', 60).nullable();
    t.string('source_detail', 255).nullable();
    t.string('landing_page', 255).nullable();
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('enquiries', (t) => {
    t.dropColumn('source');
    t.dropColumn('source_detail');
    t.dropColumn('landing_page');
  });
};
