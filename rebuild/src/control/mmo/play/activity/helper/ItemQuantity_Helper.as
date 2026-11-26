package mmo.play.activity.helper
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.Item;
   import mmo.interfaces.material.item.UserItem;

   /** REVIVAL. The later play.swf's ItemQuantity_Helper: how many of an item the player has, its name. */
   public class ItemQuantity_Helper
   {
      private static function items():IItemService
      {
         return ServiceContainer.getService(IItemService) as IItemService;
      }

      public static function getItemQuantity(id:int):int
      {
         var u:UserItem = items().getMyItemById(id);
         return u ? int(u.quantity) : 0;
      }

      public static function getItemName(id:int):String
      {
         var i:Item = items().getItemById(id);
         return i ? i.name : "物品不存在";
      }
   }
}
