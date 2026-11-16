export class MarksController {
  constructor({ marksService }) {
    this.marksService = marksService;
  }

  getMine = async (req, res) => {
    res.json(await this.marksService.getDashboard(req.user.email));
  };
}
