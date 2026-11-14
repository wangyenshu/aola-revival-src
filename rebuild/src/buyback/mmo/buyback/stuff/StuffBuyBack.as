package mmo.buyback.stuff
{
   import flash.events.EventDispatcher;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.userstate.IUserStateService;
   import mmo.interfaces.userstate.UserStates;
   
   /**
    * LATER buyback/stuffbuyback (2021) on the 2013 libraries: the 兜兜回收器 of 道具店, 服装店,
    * 家具店 and 种植园 (the era scenes open the service StuffBuyBack, IShowPanel), its panel
    * (StuffBuyBackPanel) the same as the 2010 one.
    */
   public class StuffBuyBack extends EventDispatcher implements IShowPanel
   {
      
      public function StuffBuyBack()
      {
         super();
      }
      
      public function showPanel() : void
      {
         var _loc1_:IUserStateService = ServiceContainer.getService(IUserStateService) as IUserStateService;
         _loc1_.setMyState(UserStates.Work);
         ModalDialogManager.getInstance().addModalDialog(new StuffBuyBackPanel(),AlignType.MIDDLE_CENTER,PanelEffect.NONE,true,0,0,true);
      }
   }
}

