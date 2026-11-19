export class GrievanceController {
  constructor({ grievanceService }) {
    this.grievanceService = grievanceService;
  }

  create = async (req, res) => {
    const result = await this.grievanceService.submit(
      req.user.email,
      req.body?.category,
      req.body?.text,
    );
    res.status(201).json(result);
  };

  listMine = async (req, res) => {
    res.json({ grievances: await this.grievanceService.listMine(req.user.email) });
  };

  updateStatus = async (req, res) => {
    res.json(await this.grievanceService.setStatus(req.user.email, req.params.id, req.body?.status));
  };
}
