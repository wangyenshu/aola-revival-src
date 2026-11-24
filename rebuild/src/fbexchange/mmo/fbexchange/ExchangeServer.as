package mmo.fbexchange
{
   import mmo.framework.comm.SocketClient;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.clothes.IClothesService;
   import mmo.interfaces.material.clothes.UserClothes;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;

   public class ExchangeServer
   {
      private static var instance:ExchangeServer;

      private var itemService:IItemService;
      private var clothesService:IClothesService;

      public function ExchangeServer()
      {
         super();
         itemService = ServiceContainer.getService(IItemService) as IItemService;
         clothesService = ServiceContainer.getService(IClothesService) as IClothesService;
      }

      public static function getInstance():ExchangeServer
      {
         if (instance == null) instance = new ExchangeServer();
         return instance;
      }

      public function checkClothesHas(id:int):Boolean
      {
         var c:UserClothes = clothesService.getMyClothesInfoById(id);
         return c != null && c.quantity > 0;
      }

      public function getItemById(id:int):int
      {
         var i:UserItem = itemService.getMyItemById(id);
         return i == null ? 0 : i.quantity;
      }

      public function exchange(id:int):void
      {
         SocketClient.instance.sendXtMessage("SynthesizeExtension", "57_8", {id: id, num: 1});
      }
   }
}
