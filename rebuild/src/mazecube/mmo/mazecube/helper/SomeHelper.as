package mmo.mazecube.helper
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   
   public class SomeHelper
   {
      
      private static var _instance:SomeHelper;
      
      private var imfp:IMaterialGetPanel;
      
      public function SomeHelper()
      {
         super();
         this.imfp = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
      }
      
      public static function get instance() : SomeHelper
      {
         if(_instance == null)
         {
            _instance = new SomeHelper();
         }
         return _instance;
      }
      
      public function showGainPanel(param1:int, param2:int, param3:int, param4:Function = null) : void
      {
         switch(param1)
         {
            case 101:
               this.imfp.showGettedExpPanel(param3,param4);
               break;
            case 100:
               this.imfp.showGettedMoneyPanel(param3,param4);
               break;
            default:
               this.imfp.showTips(param1,param2,param3,param4);
         }
      }
   }
}

