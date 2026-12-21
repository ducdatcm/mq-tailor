const db = require('../../config/db');

async function list(req, res, next) {
  try {
    const status = ['new', 'contacted', 'archived'].includes(req.query.status) ? req.query.status : null;
    const query = db('enquiries').orderBy('created_at', 'desc');
    if (status) query.where({ status });
    const enquiries = await query;

    // Enquiries per channel over the last 90 days, for the summary table.
    const since = new Date(Date.now() - 90 * 24 * 3600 * 1000);
    const bySource = await db('enquiries')
      .where('created_at', '>=', since)
      .select(db.raw("COALESCE(source, 'Not recorded (before tracking)') as source"))
      .count({ total: '*' })
      .sum({ contacted: db.raw("CASE WHEN status <> 'new' THEN 1 ELSE 0 END") })
      .groupBy(db.raw("COALESCE(source, 'Not recorded (before tracking)')"))
      .orderBy('total', 'desc');

    res.render('admin/enquiries/list', { title: 'Enquiries', enquiries, activeStatus: status, bySource });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const status = ['new', 'contacted', 'archived'].includes(req.body.status) ? req.body.status : 'new';
    await db('enquiries').where({ id: req.params.id }).update({ status });
    res.redirect(req.get('Referer') || '/admin/enquiries');
  } catch (err) {
    next(err);
  }
}

module.exports = { list, updateStatus };
