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
}
