package mmo.fbexchange
{
   import flash.display.Sprite;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.fb.FbExchangeTypes;
   import mmo.interfaces.fb.IFbExchangeService;

   /** The four panels by FbExchangeTypes (1 幻影冰宫, 2 倒立金字塔, 3 蚁族王朝, 4 恐龙博物馆). */
   public class FbExchangeService extends Sprite implements IFbExchangeService
   {
      public function FbExchangeService()
      {
         super();
      }

      public function showExchangePanel(type:int):void
      {
         switch (type)
         {
            case FbExchangeTypes.AIXI:
               ModalDialogManager.getInstance().addModalDialog(new IcePalace(), AlignType.MIDDLE_CENTER);
               break;
            case FbExchangeTypes.SUOLIDE:
               ModalDialogManager.getInstance().addModalDialog(new Pyramid(), AlignType.MIDDLE_CENTER);
               break;
            case FbExchangeTypes.SIWUDE:
               ModalDialogManager.getInstance().addModalDialog(new Ant(), AlignType.MIDDLE_CENTER);
               break;
            case FbExchangeTypes.DINOSAUR:
               ModalDialogManager.getInstance().addModalDialog(new Dinosaur(), AlignType.MIDDLE_CENTER);
               break;
         }
      }
   }
}
