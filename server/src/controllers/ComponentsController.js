export class ComponentsController {
  constructor({ componentsService }) {
    this.componentsService = componentsService;
  }

  getAisd = async (req, res) => {
    res.json(await this.componentsService.getAisd(req.user.email));
  };
}
